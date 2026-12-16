package com.codemy.course.module.order.usecase;

import com.codemy.course.module.order.domain.Order;
import com.codemy.course.module.order.domain.OrderItem;
import com.codemy.course.module.order.domain.Payment;
import com.codemy.course.module.order.domain.enumeration.OrderStatus;
import com.codemy.course.module.order.domain.enumeration.PaymentStatus;
import com.codemy.course.module.order.repository.OrderRepository;
import com.codemy.course.module.order.repository.PaymentRepository;
import com.codemy.course.module.order.security.PaymentWebhookVerifier;
import com.codemy.course.module.order.service.dto.PaymentCallbackRequest;
import com.codemy.course.module.order.service.dto.PaymentDTO;
import com.codemy.course.module.order.transaction.OrderPaidTransactionPublisher;
import com.codemy.course.module.shared.event.OrderPaidEvent;
import com.codemy.course.module.shared.exception.DomainAlertException;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.ConcurrencyFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Xử lý callback thanh toán idempotent: đánh dấu {@link Order} thành PAID và phát sự kiện {@link OrderPaidEvent} sau khi commit.
 */
@Component
public class HandlePaymentWebhookUseCase {

    private static final String ENTITY_NAME = "payment";
    private static final String METRIC_WEBHOOK = "codemy_payment_webhook_total";

    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final OrderPaidTransactionPublisher orderPaidTransactionPublisher;
    private final PaymentWebhookVerifier paymentWebhookVerifier;
    private MeterRegistry meterRegistry;
    private TransactionTemplate transactionTemplate;

    public HandlePaymentWebhookUseCase(
        OrderRepository orderRepository,
        PaymentRepository paymentRepository,
        OrderPaidTransactionPublisher orderPaidTransactionPublisher,
        PaymentWebhookVerifier paymentWebhookVerifier
    ) {
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.orderPaidTransactionPublisher = orderPaidTransactionPublisher;
        this.paymentWebhookVerifier = paymentWebhookVerifier;
    }

    @Autowired(required = false)
    void setMeterRegistry(ObjectProvider<MeterRegistry> provider) {
        this.meterRegistry = provider != null ? provider.getIfAvailable() : null;
    }

    @Autowired(required = false)
    void setTransactionManager(ObjectProvider<PlatformTransactionManager> provider) {
        PlatformTransactionManager txManager = provider != null ? provider.getIfAvailable() : null;
        this.transactionTemplate = txManager != null ? new TransactionTemplate(txManager) : null;
    }

    public PaymentDTO execute(PaymentCallbackRequest request, String signature) {
        try {
            paymentWebhookVerifier.verify(request, signature);
        } catch (DomainAlertException ex) {
            incrementMetric("invalid_signature");
            throw ex;
        }

        try {
            if (transactionTemplate != null) {
                return transactionTemplate.execute(status -> processInTransaction(request));
            }
            return processInTransaction(request);
        } catch (DataIntegrityViolationException | ConcurrencyFailureException ex) {
            PaymentDTO fallback = transactionTemplate != null
                ? transactionTemplate.execute(status -> resolveConcurrentFallback(request))
                : resolveConcurrentFallback(request);
            if (fallback != null) {
                incrementMetric("idempotent");
                return fallback;
            }
            throw ex;
        }
    }

    private PaymentDTO resolveConcurrentFallback(PaymentCallbackRequest request) {
        Optional<Payment> concurrentPayment = paymentRepository.findOneByIdempotencyKey(request.getIdempotencyKey());
        if (concurrentPayment.isPresent()) {
            return toDto(concurrentPayment.get());
        }
        Optional<Order> currentOrder = orderRepository.findOneWithItemsByOrderCode(request.getOrderCode());
        if (currentOrder.isPresent() && currentOrder.get().getStatus() == OrderStatus.PAID) {
            return paymentRepository.findOneByOrderId(currentOrder.get().getId())
                .map(this::toDto)
                .orElse(null);
        }
        return null;
    }

    private PaymentDTO processInTransaction(PaymentCallbackRequest request) {

        Optional<Payment> existingPayment = paymentRepository.findOneByIdempotencyKey(request.getIdempotencyKey());
        if (existingPayment.isPresent()) {
            incrementMetric("idempotent");
            return toDto(existingPayment.get());
        }

        Order order = orderRepository.findOneByOrderCodeForUpdate(request.getOrderCode())
            .orElseThrow(() -> {
                incrementMetric("rejected");
                return new DomainAlertException("Không tìm thấy đơn hàng", ENTITY_NAME, "ordernotfound");
            });
        order = orderRepository.findOneWithItemsById(order.getId()).orElse(order);

        if (order.getStatus() == OrderStatus.PAID) {
            incrementMetric("idempotent");
            return paymentRepository.findOneByOrderId(order.getId())
                .map(this::toDto)
                .orElseThrow(() -> new DomainAlertException("Đơn hàng đã được thanh toán", ENTITY_NAME, "orderalreadypaid"));
        }
        if (order.getStatus() != OrderStatus.PENDING) {
            incrementMetric("rejected");
            throw new DomainAlertException("Đơn hàng không ở trạng thái chờ thanh toán", ENTITY_NAME, "ordernotpending");
        }
        if (order.getExpiredAt() != null && order.getExpiredAt().isBefore(Instant.now())) {
            incrementMetric("rejected");
            throw new DomainAlertException("Đơn hàng đã hết hạn thanh toán", ENTITY_NAME, "orderexpired");
        }
        if (request.getAmount().compareTo(order.getFinalAmount()) < 0) {
            incrementMetric("rejected");
            throw new DomainAlertException("Số tiền thanh toán nhỏ hơn tổng giá trị đơn hàng", ENTITY_NAME, "insufficientamount");
        }

        order.setStatus(OrderStatus.PAID);
        orderRepository.save(order);

        Payment payment = paymentRepository.findOneByOrderId(order.getId()).orElseGet(Payment::new);
        payment.setOrder(order);
        payment.setPaymentMethod(request.getPaymentMethod());
        payment.setTransactionCode(request.getTransactionCode());
        payment.setIdempotencyKey(request.getIdempotencyKey());
        payment.setAmount(request.getAmount());
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setPaymentResponse(request.getRawResponse());
        payment.setPaidAt(Instant.now());

        Payment savedPayment = paymentRepository.save(payment);

        List<Long> courseIds = order.getItems().stream()
            .map(OrderItem::getCourseId)
            .collect(Collectors.toList());
        orderPaidTransactionPublisher.publishAfterCommit(
            new OrderPaidEvent(order.getId(), order.getOrderCode(), order.getUserId(), courseIds)
        );

        incrementMetric("success");
        return toDto(savedPayment);
    }

    private void incrementMetric(String result) {
        if (meterRegistry != null) {
            meterRegistry.counter(METRIC_WEBHOOK, "result", result).increment();
        }
    }

    private PaymentDTO toDto(Payment p) {
        return new PaymentDTO(
            p.getId(),
            p.getOrder().getOrderCode(),
            p.getPaymentMethod(),
            p.getTransactionCode(),
            p.getIdempotencyKey(),
            p.getAmount(),
            p.getStatus(),
            p.getPaidAt()
        );
    }
}
