package com.codemy.course.module.review.transaction;

import com.codemy.course.module.shared.event.ReviewChangedEvent;
import com.codemy.course.module.shared.outbox.OutboxEventService;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Lưu {@link ReviewChangedEvent} vào bảng transactional outbox trong cùng transaction hiện tại.
 */
@Component
public class ReviewTransactionPublisher {

    private final OutboxEventService outboxEventService;

    public ReviewTransactionPublisher(OutboxEventService outboxEventService) {
        this.outboxEventService = outboxEventService;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void publishAfterCommit(ReviewChangedEvent event) {
        outboxEventService.enqueue("CourseReview", String.valueOf(event.getCourseId()), event);
    }
}
