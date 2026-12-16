package com.codemy.course.module.order.usecase;

import com.codemy.course.module.order.domain.Order;
import com.codemy.course.module.order.domain.OrderItem;
import com.codemy.course.module.order.domain.Payment;
import com.codemy.course.module.order.domain.enumeration.OrderStatus;
import com.codemy.course.module.order.domain.enumeration.PaymentMethod;
import com.codemy.course.module.order.domain.enumeration.PaymentStatus;
import com.codemy.course.module.order.repository.OrderRepository;
import com.codemy.course.module.order.repository.PaymentRepository;
import com.codemy.course.module.order.security.PaymentWebhookVerifier;
import com.codemy.course.module.order.service.dto.PaymentCallbackRequest;
import com.codemy.course.module.order.service.dto.PaymentDTO;
import com.codemy.course.module.order.transaction.OrderPaidTransactionPublisher;
import com.codemy.course.module.shared.exception.DomainAlertException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HandlePaymentWebhookUseCaseTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private OrderPaidTransactionPublisher orderPaidTransactionPublisher;

    @Mock
    private PaymentWebhookVerifier paymentWebhookVerifier;

    @InjectMocks
    private HandlePaymentWebhookUseCase useCase;

    @Test
    void should_rejectCallback_when_signatureInvalid() {
        PaymentCallbackRequest req = new PaymentCallbackRequest();
        req.setOrderCode("ORD-123");
        doThrow(new DomainAlertException("Invalid webhook signature", "payment", "invalidwebhooksignature"))
            .when(paymentWebhookVerifier).verify(req, "bad-sig");

        assertThatThrownBy(() -> useCase.execute(req, "bad-sig"))
            .isInstanceOf(DomainAlertException.class);
        verify(orderRepository, never()).findOneWithItemsByOrderCode(any());
        verify(paymentRepository, never()).save(any());
    }

    @Test
    void should_returnExistingPayment_when_idempotencyKeyReplayed() {
        Order order = new Order();
        order.setOrderCode("ORD-123");
        Payment existing = new Payment();
        existing.setId(88L);
        existing.setOrder(order);
        existing.setPaymentMethod(PaymentMethod.PAYOS);
        existing.setTransactionCode("TX-1");
        existing.setIdempotencyKey("IDEMP-1");
        existing.setAmount(new BigDecimal("500.00"));
        existing.setStatus(PaymentStatus.SUCCESS);
        existing.setPaidAt(Instant.now());

        when(paymentRepository.findOneByIdempotencyKey("IDEMP-1")).thenReturn(Optional.of(existing));

        PaymentCallbackRequest req = new PaymentCallbackRequest();
        req.setOrderCode("ORD-123");
        req.setIdempotencyKey("IDEMP-1");
        req.setTransactionCode("TX-1");
        req.setPaymentMethod(PaymentMethod.PAYOS);
        req.setAmount(new BigDecimal("500.00"));

        PaymentDTO result = useCase.execute(req, "valid-sig");

        assertThat(result.getId()).isEqualTo(88L);
        verify(orderRepository, never()).save(any());
        verify(orderPaidTransactionPublisher, never()).publishAfterCommit(any());
    }

    @Test
    void should_markOrderPaidAndPublishEvent_when_validCallback() {
        Order order = new Order();
        order.setId(1L);
        order.setOrderCode("ORD-123");
        order.setUserId(5L);
        order.setFinalAmount(new BigDecimal("500.00"));
        order.setStatus(OrderStatus.PENDING);
        OrderItem item = new OrderItem();
        item.setCourseId(10L);
        order.addItem(item);

        when(paymentRepository.findOneByIdempotencyKey("IDEMP-2")).thenReturn(Optional.empty());
        when(orderRepository.findOneByOrderCodeForUpdate("ORD-123")).thenReturn(Optional.of(order));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> {
            Payment p = inv.getArgument(0);
            p.setId(99L);
            return p;
        });

        PaymentCallbackRequest req = new PaymentCallbackRequest();
        req.setOrderCode("ORD-123");
        req.setIdempotencyKey("IDEMP-2");
        req.setTransactionCode("TX-2");
        req.setPaymentMethod(PaymentMethod.PAYOS);
        req.setAmount(new BigDecimal("500.00"));

        PaymentDTO result = useCase.execute(req, "valid-sig");

        assertThat(result.getStatus()).isEqualTo(PaymentStatus.SUCCESS);
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PAID);
        verify(orderPaidTransactionPublisher).publishAfterCommit(any());
    }

    @Test
    void should_rejectCallback_when_orderCancelled() {
        Order order = new Order();
        order.setOrderCode("ORD-CANCEL");
        order.setStatus(OrderStatus.CANCELLED);

        when(paymentRepository.findOneByIdempotencyKey("IDEMP-3")).thenReturn(Optional.empty());
        when(orderRepository.findOneByOrderCodeForUpdate("ORD-CANCEL")).thenReturn(Optional.of(order));

        PaymentCallbackRequest req = new PaymentCallbackRequest();
        req.setOrderCode("ORD-CANCEL");
        req.setIdempotencyKey("IDEMP-3");
        req.setTransactionCode("TX-3");
        req.setPaymentMethod(PaymentMethod.VNPAY);
        req.setAmount(new BigDecimal("100.00"));

        assertThatThrownBy(() -> useCase.execute(req, "valid-sig"))
            .isInstanceOf(DomainAlertException.class);
        verify(paymentRepository, never()).save(any());
    }

    @Test
    void should_returnIdempotentPayment_when_concurrentInsertHitsUniqueConstraint() {
        Order order = new Order();
        order.setId(1L);
        order.setOrderCode("ORD-RACE");
        order.setUserId(5L);
        order.setFinalAmount(new BigDecimal("500.00"));
        order.setStatus(OrderStatus.PENDING);

        Payment committed = new Payment();
        committed.setId(77L);
        committed.setOrder(order);
        committed.setPaymentMethod(PaymentMethod.PAYOS);
        committed.setTransactionCode("TX-RACE");
        committed.setIdempotencyKey("IDEMP-RACE");
        committed.setAmount(new BigDecimal("500.00"));
        committed.setStatus(PaymentStatus.SUCCESS);
        committed.setPaidAt(Instant.now());

        when(paymentRepository.findOneByIdempotencyKey("IDEMP-RACE"))
            .thenReturn(Optional.empty())
            .thenReturn(Optional.of(committed));
        when(orderRepository.findOneByOrderCodeForUpdate("ORD-RACE")).thenReturn(Optional.of(order));
        when(paymentRepository.save(any(Payment.class))).thenThrow(new DataIntegrityViolationException("duplicate key"));

        PaymentCallbackRequest req = new PaymentCallbackRequest();
        req.setOrderCode("ORD-RACE");
        req.setIdempotencyKey("IDEMP-RACE");
        req.setTransactionCode("TX-RACE");
        req.setPaymentMethod(PaymentMethod.PAYOS);
        req.setAmount(new BigDecimal("500.00"));

        PaymentDTO result = useCase.execute(req, "valid-sig");

        assertThat(result.getId()).isEqualTo(77L);
        assertThat(result.getStatus()).isEqualTo(PaymentStatus.SUCCESS);
        verify(orderPaidTransactionPublisher, never()).publishAfterCommit(any());
    }
}
