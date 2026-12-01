package com.codemy.course.module.course.repository;

import com.codemy.course.module.course.domain.LessonResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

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
}
