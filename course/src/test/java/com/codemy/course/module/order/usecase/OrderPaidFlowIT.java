package com.codemy.course.module.order.usecase;

import com.codemy.course.CourseApp;
import com.codemy.course.config.SecurityBeanOverrideConfiguration;
import com.codemy.course.module.learning.domain.Enrollment;
import com.codemy.course.module.learning.domain.enumeration.EnrollmentSource;
import com.codemy.course.module.learning.port.EnrollmentQueryPort;
import com.codemy.course.module.learning.repository.EnrollmentRepository;
import com.codemy.course.module.order.domain.Order;
import com.codemy.course.module.order.domain.OrderItem;
import com.codemy.course.module.order.domain.enumeration.OrderStatus;
import com.codemy.course.module.order.domain.enumeration.PaymentMethod;
import com.codemy.course.module.order.repository.OrderRepository;
import com.codemy.course.module.order.repository.PaymentRepository;
import com.codemy.course.module.order.security.PaymentWebhookVerifier;
import com.codemy.course.module.order.service.dto.PaymentCallbackRequest;
import com.codemy.course.module.order.service.dto.PaymentDTO;
import com.codemy.course.module.shared.outbox.OutboxEvent;
import com.codemy.course.module.shared.outbox.OutboxEventRepository;
import com.codemy.course.module.shared.outbox.OutboxRelayScheduler;
import com.codemy.course.module.shared.outbox.OutboxStatus;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Integration test verifying the transactional after-commit boundary:
 * HandlePaymentWebhookUseCase commits Order(PAID) -> afterCommit fires OrderPaidEvent -> OrderPaidEventListener creates Enrollment.
 */
@SpringBootTest(
    classes = {SecurityBeanOverrideConfiguration.class, CourseApp.class},
    properties = "application.payment.webhook-secret=it-webhook-secret"
)
class OrderPaidFlowIT {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    @Autowired
    private EnrollmentQueryPort enrollmentQueryPort;

    @Autowired
    private HandlePaymentWebhookUseCase handlePaymentWebhookUseCase;

    @Autowired
    private PaymentWebhookVerifier paymentWebhookVerifier;

    @Autowired
    private OutboxEventRepository outboxEventRepository;

    @Autowired
    private OutboxRelayScheduler outboxRelayScheduler;

    @AfterEach
    void cleanup() {
        outboxEventRepository.deleteAll();
        paymentRepository.deleteAll();
        orderRepository.deleteAll();
        enrollmentRepository.deleteAll();
    }

    @Test
    void should_autoEnrollBuyerAfterCommit_when_paymentWebhookSucceeds() {
        Order order = new Order();
        order.setOrderCode("ORD-IT-001");
        order.setUserId(777L);
        order.setTotalAmount(new BigDecimal("250000.00"));
        order.setDiscountAmount(BigDecimal.ZERO);
        order.setFinalAmount(new BigDecimal("250000.00"));
        order.setStatus(OrderStatus.PENDING);
        order.setExpiredAt(Instant.now().plus(15, ChronoUnit.MINUTES));

        OrderItem item = new OrderItem();
        item.setCourseId(888L);
        item.setCourseTitleSnapshot("IT Course");
        item.setOriginalPrice(new BigDecimal("250000.00"));
        item.setDiscountPercent(BigDecimal.ZERO);
        item.setDiscountAmount(BigDecimal.ZERO);
        item.setFinalPrice(new BigDecimal("250000.00"));
        order.addItem(item);
        Order savedOrder = orderRepository.save(order);

        PaymentCallbackRequest request = new PaymentCallbackRequest();
        request.setOrderCode("ORD-IT-001");
        request.setIdempotencyKey("IDEMP-IT-001");
        request.setTransactionCode("TX-IT-001");
        request.setPaymentMethod(PaymentMethod.PAYOS);
        request.setAmount(new BigDecimal("250000.00"));
        String signature = paymentWebhookVerifier.computeSignature(request, "it-webhook-secret");

        PaymentDTO payment = handlePaymentWebhookUseCase.execute(request, signature);

        assertThat(payment.getId()).isNotNull();
        assertThat(orderRepository.findOneWithItemsByOrderCode("ORD-IT-001").orElseThrow().getStatus())
            .isEqualTo(OrderStatus.PAID);
        assertThat(outboxEventRepository.findAll())
            .hasSize(1)
            .allSatisfy(event -> assertThat(event.getAggregateId()).isEqualTo(String.valueOf(savedOrder.getId())));

        outboxRelayScheduler.relayBatch();

        OutboxEvent relayed = outboxEventRepository.findAll().get(0);
        assertThat(relayed.getStatus()).isEqualTo(OutboxStatus.PUBLISHED);
        assertThat(enrollmentQueryPort.hasActiveEnrollment(777L, 888L)).isTrue();
        Enrollment enrollment = enrollmentRepository.findOneByUserIdAndCourseId(777L, 888L).orElseThrow();
        assertThat(enrollment.getOrderId()).isEqualTo(savedOrder.getId());
        assertThat(enrollment.getSource()).isEqualTo(EnrollmentSource.PURCHASE);
    }
}
