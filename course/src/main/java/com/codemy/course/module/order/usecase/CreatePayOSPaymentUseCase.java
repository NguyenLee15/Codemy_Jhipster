package com.codemy.course.module.order.usecase;

import com.codemy.course.module.order.domain.Order;
import com.codemy.course.module.order.domain.Payment;
import com.codemy.course.module.order.domain.enumeration.OrderStatus;
import com.codemy.course.module.order.domain.enumeration.PaymentMethod;
import com.codemy.course.module.order.domain.enumeration.PaymentStatus;
import com.codemy.course.module.order.repository.OrderRepository;
import com.codemy.course.module.order.repository.PaymentRepository;
import com.codemy.course.module.order.service.OrderAccessSupport;
import com.codemy.course.module.order.service.PayOSClient;
import com.codemy.course.module.order.service.dto.PayOSPaymentResponseDTO;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

/**
 * Tạo hoặc tái sử dụng liên kết thanh toán VietQR PayOS cho đơn hàng đang chờ của học viên.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class CreatePayOSPaymentUseCase {

    private static final String ENTITY_NAME = "payment";
    private static final long PAYOS_DYNAMIC_PREFIX = 3_000_000_000_000L;
    private static final long PAYOS_ORDER_ID_MULTIPLIER = 100_000L;

    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final OrderAccessSupport orderAccessSupport;
    private final PayOSClient payOSClient;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate transactionTemplate;

    public PayOSPaymentResponseDTO execute(String orderCode) {
        PayOSPrepareResult prepared = transactionTemplate.execute(status -> preparePayment(orderCode));
        if (prepared.cachedResponse() != null) {
            return prepared.cachedResponse();
        }

        long payosOrderCode = PAYOS_DYNAMIC_PREFIX
            + (prepared.orderId * PAYOS_ORDER_ID_MULTIPLIER)
            + (Instant.now().getEpochSecond() % PAYOS_ORDER_ID_MULTIPLIER);
        Map<String, Object> payosResult = payOSClient.createPaymentLink(
            payosOrderCode,
            prepared.paymentAmount,
            "Codemy " + prepared.orderId
        );
        String checkoutUrl = (String) payosResult.get("checkoutUrl");
        String qrCode = (String) payosResult.get("qrCode");
        log.info("PayOS link created for order {} (payosCode={}): hasQr={}, qrLength={}",
            prepared.orderCode, payosOrderCode,
            qrCode != null && !qrCode.isEmpty(), qrCode != null ? qrCode.length() : 0);

        return transactionTemplate.execute(status -> savePaymentLink(
            prepared.orderCode, prepared.paymentAmount, payosOrderCode, checkoutUrl, qrCode
        ));
    }

    private PayOSPrepareResult preparePayment(String orderCode) {
        Order order = orderRepository.findOneByOrderCodeForUpdate(orderCode)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy đơn hàng", ENTITY_NAME, "ordernotfound"));

        orderAccessSupport.verifyOrderAccess(order, ENTITY_NAME, "Không có quyền thanh toán đơn hàng này");

        if (order.getStatus() == OrderStatus.PAID) {
            throw new DomainAlertException("Đơn hàng đã được thanh toán", ENTITY_NAME, "orderalreadypaid");
        }
        if (order.getStatus() != OrderStatus.PENDING) {
            throw new DomainAlertException("Đơn hàng không ở trạng thái chờ thanh toán", ENTITY_NAME, "ordernotpending");
        }
        if (order.getExpiredAt() != null && order.getExpiredAt().isBefore(Instant.now())) {
            order.setStatus(OrderStatus.CANCELLED);
            orderRepository.save(order);
            throw new DomainAlertException("Đơn hàng đã hết hạn thanh toán", ENTITY_NAME, "orderexpired");
        }

        BigDecimal paymentAmount = order.getFinalAmount();
        if (paymentAmount == null || paymentAmount.signum() <= 0) {
            throw new DomainAlertException("Số tiền đơn hàng không hợp lệ", ENTITY_NAME, "invalidamount");
        }

        String idempotencyKey = "PAYOS:" + order.getOrderCode();
        Payment payment = paymentRepository.findOneByIdempotencyKey(idempotencyKey)
            .orElseGet(() -> paymentRepository.findOneByOrderId(order.getId()).orElseGet(() -> {
                Payment p = new Payment();
                p.setOrder(order);
                p.setPaymentMethod(PaymentMethod.PAYOS);
                p.setStatus(PaymentStatus.PENDING);
                return p;
            }));

        boolean amountChanged = payment.getAmount() == null || payment.getAmount().compareTo(paymentAmount) != 0;
        if (amountChanged) {
            payment.setPaymentResponse(null);
        }
        payment.setAmount(paymentAmount);
        payment.setPaymentMethod(PaymentMethod.PAYOS);
        payment.setIdempotencyKey(idempotencyKey);
        paymentRepository.save(payment);

        PayOSPaymentResponseDTO cached = readCachedLink(order.getOrderCode(), paymentAmount, payment.getPaymentResponse());
        if (cached != null) {
            return new PayOSPrepareResult(order.getId(), order.getOrderCode(), paymentAmount, cached);
        }
        return new PayOSPrepareResult(order.getId(), order.getOrderCode(), paymentAmount, null);
    }

    private PayOSPaymentResponseDTO savePaymentLink(
        String orderCode,
        BigDecimal paymentAmount,
        long payosOrderCode,
        String checkoutUrl,
        String qrCode
    ) {
        Order order = orderRepository.findOneByOrderCodeForUpdate(orderCode)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy đơn hàng", ENTITY_NAME, "ordernotfound"));
        if (order.getStatus() == OrderStatus.PAID) {
            throw new DomainAlertException("Đơn hàng đã được thanh toán", ENTITY_NAME, "orderalreadypaid");
        }
        if (order.getStatus() != OrderStatus.PENDING) {
            throw new DomainAlertException("Đơn hàng không ở trạng thái chờ thanh toán", ENTITY_NAME, "ordernotpending");
        }
        if (order.getExpiredAt() != null && order.getExpiredAt().isBefore(Instant.now())) {
            order.setStatus(OrderStatus.CANCELLED);
            orderRepository.save(order);
            throw new DomainAlertException("Đơn hàng đã hết hạn thanh toán", ENTITY_NAME, "orderexpired");
        }
        String idempotencyKey = "PAYOS:" + order.getOrderCode();
        Payment payment = paymentRepository.findOneByIdempotencyKey(idempotencyKey)
            .orElseGet(() -> orderAccessSupport.findOrInitPayOSPayment(order));
        PayOSPaymentResponseDTO existingCached = readCachedLink(order.getOrderCode(), paymentAmount, payment.getPaymentResponse());
        if (existingCached != null) {
            return existingCached;
        }
        payment.setAmount(paymentAmount);
        payment.setPaymentMethod(PaymentMethod.PAYOS);
        payment.setIdempotencyKey(idempotencyKey);
        cacheLink(payment, payosOrderCode, checkoutUrl, qrCode);
        paymentRepository.save(payment);

        return new PayOSPaymentResponseDTO(
            order.getOrderCode(),
            checkoutUrl,
            qrCode,
            paymentAmount,
            PaymentStatus.PENDING.name(),
            "Khởi tạo liên kết thanh toán VietQR PayOS thành công"
        );
    }

    private static final class PayOSPrepareResult {
        private final Long orderId;
        private final String orderCode;
        private final BigDecimal paymentAmount;
        private final PayOSPaymentResponseDTO cachedResponse;

        private PayOSPrepareResult(
            Long orderId,
            String orderCode,
            BigDecimal paymentAmount,
            PayOSPaymentResponseDTO cachedResponse
        ) {
            this.orderId = orderId;
            this.orderCode = orderCode;
            this.paymentAmount = paymentAmount;
            this.cachedResponse = cachedResponse;
        }

        private PayOSPaymentResponseDTO cachedResponse() {
            return cachedResponse;
        }
    }

    private PayOSPaymentResponseDTO readCachedLink(String orderCode, BigDecimal amount, String rawResponse) {
        if (rawResponse == null || rawResponse.trim().isEmpty()) {
            return null;
        }
        try {
            JsonNode node = objectMapper.readTree(rawResponse);
            String checkoutUrl = node.path("checkoutUrl").asText(null);
            String qrCode = node.path("qrCode").asText("");
            if (checkoutUrl != null && !checkoutUrl.isEmpty() && !qrCode.isEmpty()) {
                return new PayOSPaymentResponseDTO(
                    orderCode,
                    checkoutUrl,
                    qrCode,
                    amount,
                    PaymentStatus.PENDING.name(),
                    "Tải thông tin thanh toán VietQR PayOS thành công"
                );
            }
        } catch (Exception ex) {
            log.warn("Unable to parse cached PayOS paymentResponse: {}", ex.getMessage());
        }
        return null;
    }

    private void cacheLink(Payment payment, long payosOrderCode, String checkoutUrl, String qrCode) {
        try {
            Map<String, Object> cacheData = new HashMap<>();
            cacheData.put("payosOrderCode", payosOrderCode);
            cacheData.put("checkoutUrl", checkoutUrl);
            cacheData.put("qrCode", qrCode != null ? qrCode : "");
            payment.setPaymentResponse(objectMapper.writeValueAsString(cacheData));
        } catch (Exception ex) {
            log.warn("Unable to serialize PayOS paymentResponse: {}", ex.getMessage());
        }
    }
}
