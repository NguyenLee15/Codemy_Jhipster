package com.codemy.course.module.order.usecase;

import com.codemy.course.module.order.domain.Order;
import com.codemy.course.module.order.domain.OrderItem;
import com.codemy.course.module.order.domain.Payment;
import com.codemy.course.module.order.domain.enumeration.OrderStatus;
import com.codemy.course.module.order.domain.enumeration.PaymentMethod;
import com.codemy.course.module.order.domain.enumeration.PaymentStatus;
import com.codemy.course.module.order.repository.OrderRepository;
import com.codemy.course.module.order.repository.PaymentRepository;
import com.codemy.course.module.order.service.OrderAccessSupport;
import com.codemy.course.module.order.service.PayOSClient;
import com.codemy.course.module.order.transaction.OrderPaidTransactionPublisher;
import com.codemy.course.module.shared.event.OrderPaidEvent;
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
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Chủ động truy vấn PayOS để đối soát đơn hàng đang chờ khi webhook không gọi được về máy local.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ReconcilePayOSPaymentUseCase {

    private static final String ENTITY_NAME = "order";
    private static final long PAYOS_ORDER_CODE_OFFSET = 2_026_000_000_000L;
    private static final String PAYOS_WEB_PREFIX = "https://pay.payos.vn/web/";

    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final OrderAccessSupport orderAccessSupport;
    private final PayOSClient payOSClient;
    private final OrderPaidTransactionPublisher orderPaidTransactionPublisher;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate transactionTemplate;

    public Map<String, Object> execute(String orderCode) {
        ReconcilePrepareResult prepared = transactionTemplate.execute(status -> prepareReconcile(orderCode));
        if (prepared.earlyResponse != null) {
            return prepared.earlyResponse;
        }

        Map<String, Object> payOS = payOSClient.getPaymentLinkInformation(prepared.payosLookupId);
        if (payOS.isEmpty()) {
            return response("PENDING", "Chưa lấy được thông tin giao dịch từ PayOS");
        }

        String payosStatus = String.valueOf(payOS.getOrDefault("status", "PENDING"));
        if (!"PAID".equalsIgnoreCase(payosStatus)) {
            return response(payosStatus, "PayOS chưa xác nhận thanh toán");
        }

        BigDecimal paidAmount = parseAmount(payOS.get("amount"));
        String reference = payOS.get("reference") != null
            ? String.valueOf(payOS.get("reference"))
            : "RECONCILED-" + prepared.payosLookupId;

        return transactionTemplate.execute(status -> finalizeReconcile(orderCode, prepared.payosLookupId, paidAmount, reference));
    }

    private ReconcilePrepareResult prepareReconcile(String orderCode) {
        Order order = orderRepository.findOneByOrderCodeForUpdate(orderCode)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy đơn hàng", ENTITY_NAME, "ordernotfound"));

        orderAccessSupport.verifyOrderAccess(order, ENTITY_NAME, "Không có quyền đối soát đơn hàng này");

        if (order.getStatus() == OrderStatus.PAID) {
            return new ReconcilePrepareResult(null, response("PAID", "Đơn hàng đã được ghi nhận"));
        }
        if (order.getStatus() != OrderStatus.PENDING) {
            return new ReconcilePrepareResult(null, response(order.getStatus().name(), "Đơn hàng không còn ở trạng thái chờ thanh toán"));
        }
        if (order.getExpiredAt() != null && order.getExpiredAt().isBefore(Instant.now())) {
            order.setStatus(OrderStatus.CANCELLED);
            orderRepository.save(order);
            return new ReconcilePrepareResult(null, response("CANCELLED", "Đơn hàng đã hết hạn thanh toán"));
        }

        Payment payment = orderAccessSupport.findOrInitPayOSPayment(order);
        String payosLookupId = resolvePayOSLookupId(order, payment);
        return new ReconcilePrepareResult(payosLookupId, null);
    }

    private Map<String, Object> finalizeReconcile(
        String orderCode,
        String payosLookupId,
        BigDecimal paidAmount,
        String reference
    ) {
        Order order = orderRepository.findOneByOrderCodeForUpdate(orderCode)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy đơn hàng", ENTITY_NAME, "ordernotfound"));

        if (order.getStatus() == OrderStatus.PAID) {
            return response("PAID", "Đơn hàng đã được ghi nhận");
        }
        if (order.getStatus() != OrderStatus.PENDING) {
            return response(order.getStatus().name(), "Đơn hàng không còn ở trạng thái chờ thanh toán");
        }
        if (order.getExpiredAt() != null && order.getExpiredAt().isBefore(Instant.now())) {
            order.setStatus(OrderStatus.CANCELLED);
            orderRepository.save(order);
            return response("CANCELLED", "Đơn hàng đã hết hạn thanh toán");
        }
        if (paidAmount == null || order.getFinalAmount() == null || paidAmount.compareTo(order.getFinalAmount()) < 0) {
            throw new DomainAlertException("Số tiền PayOS không khớp đơn hàng", ENTITY_NAME, "invalidamount");
        }

        String idempotencyKey = "PAYOS:" + order.getOrderCode();
        Payment payment = orderAccessSupport.findOrInitPayOSPayment(order);

        order.setStatus(OrderStatus.PAID);
        orderRepository.save(order);

        payment.setOrder(order);
        payment.setPaymentMethod(PaymentMethod.PAYOS);
        payment.setIdempotencyKey(idempotencyKey);
        payment.setAmount(order.getFinalAmount());
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setTransactionCode(reference);
        payment.setPaidAt(Instant.now());
        paymentRepository.save(payment);

        Order loadedOrder = orderRepository.findOneWithItemsById(order.getId()).orElse(order);
        List<Long> courseIds = loadedOrder.getItems().stream()
            .map(OrderItem::getCourseId)
            .collect(Collectors.toList());
        orderPaidTransactionPublisher.publishAfterCommit(
            new OrderPaidEvent(loadedOrder.getId(), loadedOrder.getOrderCode(), loadedOrder.getUserId(), courseIds)
        );

        log.info("Reconciled PayOS payment for order {} via lookupId {}", order.getOrderCode(), payosLookupId);
        return response("PAID", "Đã đối soát và cập nhật thanh toán");
    }

    private static final class ReconcilePrepareResult {
        private final String payosLookupId;
        private final Map<String, Object> earlyResponse;

        private ReconcilePrepareResult(String payosLookupId, Map<String, Object> earlyResponse) {
            this.payosLookupId = payosLookupId;
            this.earlyResponse = earlyResponse;
        }
    }

    private String resolvePayOSLookupId(Order order, Payment payment) {
        String rawResponse = payment.getPaymentResponse();
        if (rawResponse != null && !rawResponse.trim().isEmpty()) {
            try {
                JsonNode node = objectMapper.readTree(rawResponse);
                JsonNode payosOrderCodeNode = node.path("payosOrderCode");
                if (!payosOrderCodeNode.isMissingNode() && !payosOrderCodeNode.isNull()) {
                    String code = payosOrderCodeNode.asText("");
                    if (!code.isEmpty() && !"0".equals(code)) {
                        return code;
                    }
                }
                String checkoutUrl = node.path("checkoutUrl").asText("");
                if (checkoutUrl.startsWith(PAYOS_WEB_PREFIX)) {
                    String linkId = checkoutUrl.substring(PAYOS_WEB_PREFIX.length()).trim();
                    if (!linkId.isEmpty()) {
                        return linkId;
                    }
                }
            } catch (Exception ex) {
                log.warn("Unable to parse paymentResponse during PayOS reconcile for order {}: {}",
                    order.getOrderCode(), ex.getMessage());
            }
        }
        if (payment.getTransactionCode() != null && !payment.getTransactionCode().trim().isEmpty()) {
            return payment.getTransactionCode().trim();
        }
        return String.valueOf(PAYOS_ORDER_CODE_OFFSET + order.getId());
    }

    private BigDecimal parseAmount(Object amountObj) {
        if (amountObj == null) {
            return null;
        }
        try {
            return new BigDecimal(String.valueOf(amountObj));
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private Map<String, Object> response(String status, String message) {
        Map<String, Object> res = new HashMap<>();
        res.put("status", status);
        res.put("message", message);
        return res;
    }
}
