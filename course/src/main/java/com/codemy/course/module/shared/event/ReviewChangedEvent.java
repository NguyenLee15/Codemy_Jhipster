package com.codemy.course.module.shared.event;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Getter;

import java.math.BigDecimal;

/**
 * Domain event phát ra sau khi đánh giá khóa học được tạo/cập nhật và commit thành công.
 */
@Getter
public class ReviewChangedEvent {
    private final Long courseId;
    private final BigDecimal averageRating;
    private final int totalReviews;

    @JsonCreator
    public ReviewChangedEvent(
        @JsonProperty("courseId") Long courseId,
        @JsonProperty("averageRating") BigDecimal averageRating,
        @JsonProperty("totalReviews") int totalReviews
    ) {
        this.courseId = courseId;
        this.averageRating = averageRating;
        this.totalReviews = totalReviews;
    }
}
