package com.codemy.course.module.order.transaction;

import com.codemy.course.module.shared.event.OrderPaidEvent;
import com.codemy.course.module.shared.outbox.OutboxEventService;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Lưu {@link OrderPaidEvent} vào bảng transactional outbox trong cùng transaction hiện tại.
 */
@Component
public class OrderPaidTransactionPublisher {

    private final OutboxEventService outboxEventService;

    public OrderPaidTransactionPublisher(OutboxEventService outboxEventService) {
        this.outboxEventService = outboxEventService;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void publishAfterCommit(OrderPaidEvent event) {
        outboxEventService.enqueue("Order", String.valueOf(event.getOrderId()), event);
    }
}
