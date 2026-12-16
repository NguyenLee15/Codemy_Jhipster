package com.codemy.course.module.learning.repository;

import com.codemy.course.module.learning.domain.Enrollment;
import com.codemy.course.module.learning.domain.enumeration.EnrollmentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    Optional<Enrollment> findOneByUserIdAndCourseId(Long userId, Long courseId);

    boolean existsByUserIdAndCourseIdAndStatus(Long userId, Long courseId, EnrollmentStatus status);

    boolean existsByUserIdAndCourseIdAndStatusIn(Long userId, Long courseId, Collection<EnrollmentStatus> statuses);

    long countByCourseIdAndStatusIn(Long courseId, Collection<EnrollmentStatus> statuses);

    @Query("SELECT e.courseId, COUNT(e) FROM Enrollment e WHERE e.courseId IN :courseIds AND e.status IN :statuses GROUP BY e.courseId")
    List<Object[]> countByCourseIdInAndStatusIn(
        @Param("courseIds") Collection<Long> courseIds,
        @Param("statuses") Collection<EnrollmentStatus> statuses
    );

    Page<Enrollment> findAllByUserId(Long userId, Pageable pageable);

    Page<Enrollment> findAllByUserIdAndStatusOrderByEnrolledAtDesc(Long userId, EnrollmentStatus status, Pageable pageable);
}
