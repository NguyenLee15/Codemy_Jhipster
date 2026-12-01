package com.codemy.course.module.learning.service.dto;

import com.codemy.course.module.learning.domain.enumeration.EnrollmentStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.io.Serializable;
import java.time.Instant;

@Getter
@AllArgsConstructor
public class EnrollmentDTO implements Serializable {
    private final Long id;
    private final Long userId;
    private final Long courseId;
    private final EnrollmentStatus status;
    private final Instant enrolledAt;
}
