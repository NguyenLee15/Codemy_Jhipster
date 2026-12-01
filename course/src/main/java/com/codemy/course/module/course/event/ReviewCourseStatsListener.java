package com.codemy.course.module.course.event;

import com.codemy.course.module.course.port.CourseWritePort;
import com.codemy.course.module.shared.event.ReviewChangedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
public class ReviewCourseStatsListener {

    private final CourseWritePort courseWritePort;

    @EventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onReviewChanged(ReviewChangedEvent event) {
        if (event == null || event.getCourseId() == null) {
            return;
        }
        courseWritePort.updateRatingStats(event.getCourseId(), event.getAverageRating(), event.getTotalReviews());
    }
}
