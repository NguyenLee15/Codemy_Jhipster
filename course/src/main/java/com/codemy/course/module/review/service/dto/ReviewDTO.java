package com.codemy.course.module.review.service.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.io.Serializable;
import java.time.Instant;

@Getter
@AllArgsConstructor
public class ReviewDTO implements Serializable {
    private static final long serialVersionUID = 1L;
    private final Long id;
    private final Long courseId;
    private final Long userId;
    private final String reviewerName;
    private final Integer rating;
    private final String comment;
    private final Instant createdDate;
}
