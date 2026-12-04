package com.codemy.course.module.learning.port;

/**
 * Port chỉ đọc do module {@code learning} cung cấp cho các module tiêu thụ (order, review).
 */
public interface EnrollmentQueryPort {

    boolean hasActiveEnrollment(Long userId, Long courseId);

    boolean hasCourseAccess(Long userId, Long courseId);

    long countEnrolledStudents(Long courseId);
}
