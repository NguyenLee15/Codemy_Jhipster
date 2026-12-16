package com.codemy.course.module.course.service;

import com.codemy.course.module.course.service.dto.LessonResourceDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Service quản lý tài nguyên đính kèm của bài học.
 */
public interface LessonResourceService {

    /**
     * Tạo mới một tài nguyên đính kèm cho bài học.
     */
    LessonResourceDTO create(Long lessonId, LessonResourceDTO dto);

    /**
     * Lấy danh sách tài nguyên đính kèm của bài học có phân trang.
     */
    Page<LessonResourceDTO> findByLesson(Long lessonId, Pageable pageable);

    /**
     * Cập nhật tài nguyên đính kèm của bài học.
     */
    LessonResourceDTO update(Long id, LessonResourceDTO dto);

    /**
     * Xóa tài nguyên đính kèm của bài học.
     */
    void delete(Long id);
}
