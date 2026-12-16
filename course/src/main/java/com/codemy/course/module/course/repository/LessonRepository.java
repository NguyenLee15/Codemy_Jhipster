package com.codemy.course.module.course.repository;

import com.codemy.course.module.course.domain.Lesson;
import com.codemy.course.module.course.domain.enumeration.LessonStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * Repository quản lý bài học ({@link Lesson}).
 */
@Repository
public interface LessonRepository extends JpaRepository<Lesson, Long> {

    /**
     * Lấy bài học theo ID kèm chương học và khóa học.
     */
    @EntityGraph(attributePaths = {"section", "section.course"})
    Optional<Lesson> findOneWithSectionAndCourseById(Long id);

    /**
     * Lấy danh sách bài học trong chương phân trang theo {@code orderIndex}.
     */
    Page<Lesson> findAllBySectionIdOrderByOrderIndexAsc(Long sectionId, Pageable pageable);

    /**
     * Lấy danh sách bài học trong chương theo trạng thái, sắp xếp theo {@code orderIndex}.
     */
    Page<Lesson> findAllBySectionIdAndStatusOrderByOrderIndexAsc(Long sectionId, LessonStatus status, Pageable pageable);

    /**
     * Lấy toàn bộ bài học của khóa học theo thứ tự chương và bài học.
     */
    @EntityGraph(attributePaths = "section")
    List<Lesson> findAllBySectionCourseIdAndStatusOrderBySectionOrderIndexAscOrderIndexAsc(Long courseId, LessonStatus status);

    /**
     * Đếm số bài học theo trạng thái cho nhiều khóa học cùng lúc.
     */
    @Query("SELECT l.section.course.id, COUNT(l) FROM Lesson l WHERE l.section.course.id IN :courseIds AND l.status = :status GROUP BY l.section.course.id")
    List<Object[]> countByCourseIdsAndStatus(
        @Param("courseIds") Collection<Long> courseIds,
        @Param("status") LessonStatus status
    );

    /**
     * Kiểm tra bài học đã xuất bản có thuộc về khóa học hay không.
     */
    boolean existsByIdAndSectionCourseIdAndStatus(Long lessonId, Long courseId, LessonStatus status);

    /**
     * Đếm số bài học của khóa học theo trạng thái.
     */
    long countBySectionCourseIdAndStatus(Long courseId, LessonStatus status);
}
