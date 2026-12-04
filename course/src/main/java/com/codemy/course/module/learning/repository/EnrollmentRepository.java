package com.codemy.course.module.learning.repository;

import com.codemy.course.module.learning.domain.Enrollment;
import com.codemy.course.module.learning.domain.enumeration.EnrollmentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.Optional;

@Repository
public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    Optional<Enrollment> findOneByUserIdAndCourseId(Long userId, Long courseId);

    boolean existsByUserIdAndCourseIdAndStatus(Long userId, Long courseId, EnrollmentStatus status);

    boolean existsByUserIdAndCourseIdAndStatusIn(Long userId, Long courseId, Collection<EnrollmentStatus> statuses);

    long countByCourseIdAndStatusIn(Long courseId, Collection<EnrollmentStatus> statuses);

    Page<Enrollment> findAllByUserId(Long userId, Pageable pageable);
}
