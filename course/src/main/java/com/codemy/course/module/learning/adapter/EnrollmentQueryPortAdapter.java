package com.codemy.course.module.learning.adapter;

import com.codemy.course.module.learning.domain.enumeration.EnrollmentStatus;
import com.codemy.course.module.learning.port.EnrollmentQueryPort;
import com.codemy.course.module.learning.repository.EnrollmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;

@Component
@RequiredArgsConstructor
public class EnrollmentQueryPortAdapter implements EnrollmentQueryPort {

    private final EnrollmentRepository enrollmentRepository;

    @Override
    @Transactional(readOnly = true)
    public boolean hasActiveEnrollment(Long userId, Long courseId) {
        if (userId == null || courseId == null) {
            return false;
        }
        return enrollmentRepository.existsByUserIdAndCourseIdAndStatus(userId, courseId, EnrollmentStatus.ACTIVE);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean hasCourseAccess(Long userId, Long courseId) {
        if (userId == null || courseId == null) {
            return false;
        }
        return enrollmentRepository.existsByUserIdAndCourseIdAndStatusIn(
            userId,
            courseId,
            Arrays.asList(EnrollmentStatus.ACTIVE, EnrollmentStatus.COMPLETED)
        );
    }

    @Override
    @Transactional(readOnly = true)
    public long countEnrolledStudents(Long courseId) {
        if (courseId == null) {
            return 0L;
        }
        return enrollmentRepository.countByCourseIdAndStatusIn(
            courseId,
            Arrays.asList(EnrollmentStatus.ACTIVE, EnrollmentStatus.COMPLETED)
        );
    }
}
