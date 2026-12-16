package com.codemy.course.module.course.repository;

import com.codemy.course.module.course.domain.LessonResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository quản lý tài nguyên đính kèm bài học ({@link LessonResource}).
 */
@Repository
public interface LessonResourceRepository extends JpaRepository<LessonResource, Long> {

    /**
     * Lấy danh sách tài nguyên của bài học phân trang.
     */
    Page<LessonResource> findAllByLessonId(Long lessonId, Pageable pageable);

    /**
     * Lấy toàn bộ tài nguyên của bài học.
     */
    List<LessonResource> findAllByLessonId(Long lessonId);

    /**
     * Lấy tài nguyên kèm thông tin khóa học để kiểm tra quyền trong 1 truy vấn.
     */
    @EntityGraph(attributePaths = {"lesson", "lesson.section", "lesson.section.course"})
    Optional<LessonResource> findOneWithCourseById(Long id);
}
