package com.codemy.course.module.order.usecase;

import com.codemy.course.module.order.domain.Order;
import com.codemy.course.module.order.domain.OrderItem;
import com.codemy.course.module.order.domain.Payment;
import com.codemy.course.module.order.domain.enumeration.OrderStatus;
import com.codemy.course.module.order.domain.enumeration.PaymentMethod;
import com.codemy.course.module.order.domain.enumeration.PaymentStatus;
import com.codemy.course.module.order.repository.OrderRepository;
import com.codemy.course.module.order.repository.PaymentRepository;
import com.codemy.course.module.order.service.PayOSClient;
import com.codemy.course.module.order.transaction.OrderPaidTransactionPublisher;
import com.codemy.course.module.shared.event.OrderPaidEvent;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Xác thực và xử lý thông báo webhook từ PayOS theo cơ chế idempotent.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class HandlePayOSWebhookUseCase {

    private static final long PAYOS_ORDER_CODE_OFFSET = 2_026_000_000_000L;
    private static final long PAYOS_DYNAMIC_PREFIX = 3_000_000_000_000L;
    private static final long PAYOS_ORDER_ID_MULTIPLIER = 100_000L;

    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final OrderPaidTransactionPublisher orderPaidTransactionPublisher;
    private final PayOSClient payOSClient;
    private final ObjectMapper objectMapper;

    @Transactional
    @SuppressWarnings("unchecked")
    public Map<String, Object> execute(Map<String, Object> payload) {
        if (payload == null) {
            return errorResponse("Payload is null");
        }
        Object dataObj = payload.get("data");
        Object signatureObj = payload.get("signature");
        if (!(dataObj instanceof Map) || !(signatureObj instanceof String)) {
            return errorResponse("Thiếu data hoặc signature");
        }

        Map<String, Object> data = (Map<String, Object>) dataObj;
        String signature = (String) signatureObj;
        if (!payOSClient.verifyWebhook(data, signature)) {
            log.warn("Invalid PayOS webhook signature");
            return errorResponse("Chữ ký số không hợp lệ");
        }
        if (!"00".equals(String.valueOf(data.get("code")))) {
            return errorResponse("PayOS không xác nhận giao dịch thành công");
        }
        Object orderCodeObj = data.get("orderCode");
        if (orderCodeObj == null) {
            return errorResponse("Thiếu orderCode trong payload");
        }

        Optional<Order> orderOpt = resolveOrder(String.valueOf(orderCodeObj));
        if (orderOpt.isEmpty()) {
            return errorResponse("Order Not Found: " + orderCodeObj);
        }

        Order order = orderOpt.get();
        if (order.getStatus() == OrderStatus.PAID) {
            return successResponse("Success (Already paid)");
        }
        if (order.getStatus() != OrderStatus.PENDING) {
            return errorResponse("Đơn hàng không còn ở trạng thái chờ thanh toán");
        }

        BigDecimal paidAmount = parseAmount(data.get("amount"));
        if (paidAmount == null || paidAmount.compareTo(order.getFinalAmount()) < 0) {
            return errorResponse("Số tiền thanh toán không đủ");
        }

        order.setStatus(OrderStatus.PAID);
        orderRepository.save(order);

        String idempotencyKey = "PAYOS:" + order.getOrderCode();
        Payment payment = paymentRepository.findOneByIdempotencyKey(idempotencyKey)
            .orElseGet(() -> paymentRepository.findOneByOrderId(order.getId()).orElseGet(Payment::new));
        payment.setOrder(order);
        payment.setPaymentMethod(PaymentMethod.PAYOS);
        payment.setIdempotencyKey(idempotencyKey);
        payment.setTransactionCode(data.get("reference") != null ? String.valueOf(data.get("reference")) : null);
        payment.setAmount(paidAmount);
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setPaidAt(Instant.now());
        payment.setPaymentResponse(serializePayload(payload));
        paymentRepository.save(payment);

        List<Long> courseIds = order.getItems().stream()
            .map(OrderItem::getCourseId)
            .collect(Collectors.toList());
        orderPaidTransactionPublisher.publishAfterCommit(
            new OrderPaidEvent(order.getId(), order.getOrderCode(), order.getUserId(), courseIds)
        );
        return successResponse("Success");
    }

    private Optional<Order> resolveOrder(String orderCodeStr) {
        try {
            long rawCode = Long.parseLong(orderCodeStr);
            long id;
            if (rawCode >= PAYOS_DYNAMIC_PREFIX) {
                id = (rawCode - PAYOS_DYNAMIC_PREFIX) / PAYOS_ORDER_ID_MULTIPLIER;
            } else if (rawCode > PAYOS_ORDER_CODE_OFFSET) {
                id = rawCode - PAYOS_ORDER_CODE_OFFSET;
            } else {
                id = rawCode;
            }
            Optional<Order> byId = orderRepository.findOneWithItemsById(id);
            if (byId.isPresent()) {
                return byId;
            }
        } catch (NumberFormatException ignored) {
            // Thử tìm theo mã đơn hàng dạng chuỗi bên dưới
        }
        Optional<Order> byCode = orderRepository.findOneWithItemsByOrderCode(orderCodeStr);
        if (byCode.isPresent()) {
            return byCode;
        }
        return orderRepository.findOneWithItemsByOrderCode("ORD-" + orderCodeStr);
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

    private String serializePayload(Map<String, Object> payload) {
        try {
            return objectMapper.writeValueAsString(payload);
        } catch (Exception ex) {
            return null;
        }
    }

    private Map<String, Object> successResponse(String message) {
        Map<String, Object> res = new HashMap<>();
        res.put("error", 0);
        res.put("message", message);
        return res;
    }

    private Map<String, Object> errorResponse(String message) {
        Map<String, Object> res = new HashMap<>();
        res.put("error", -1);
        res.put("message", message);
        return res;
    }
}
