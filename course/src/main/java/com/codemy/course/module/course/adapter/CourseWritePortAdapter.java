package com.codemy.course.module.course.adapter;

import com.codemy.course.module.course.port.CourseWritePort;
import com.codemy.course.module.course.repository.CourseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Component
@RequiredArgsConstructor
public class CourseWritePortAdapter implements CourseWritePort {

    private final CourseRepository courseRepository;

    @Override
    @Transactional
    public void updateRatingStats(Long courseId, BigDecimal averageRating, int totalReviews) {
        if (courseId == null) {
            return;
        }
        courseRepository.updateRatingStats(
            courseId,
            averageRating != null ? averageRating : BigDecimal.ZERO,
            Math.max(0, totalReviews)
        );
    }
}
