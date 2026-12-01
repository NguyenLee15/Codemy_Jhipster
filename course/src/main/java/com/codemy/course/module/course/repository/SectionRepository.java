package com.codemy.course.module.course.repository;

import com.codemy.course.module.course.domain.Section;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository quản lý chương học ({@link Section}).
 */
@Repository
public interface SectionRepository extends JpaRepository<Section, Long> {

    /**
     * Lấy chương học theo ID kèm thông tin khóa học.
     */
    @EntityGraph(attributePaths = "course")
    Optional<Section> findOneWithCourseById(Long id);

    /**
     * Lấy danh sách chương học của khóa học phân trang theo thứ tự {@code orderIndex}.
     */
    Page<Section> findAllByCourseIdOrderByOrderIndexAsc(Long courseId, Pageable pageable);

    /**
     * Lấy toàn bộ chương học của khóa học sắp xếp theo {@code orderIndex}.
     */
    List<Section> findAllByCourseIdOrderByOrderIndexAsc(Long courseId);
}
