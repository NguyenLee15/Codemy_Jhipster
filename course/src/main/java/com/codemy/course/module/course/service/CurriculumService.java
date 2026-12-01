package com.codemy.course.module.course.service;

import com.codemy.course.module.course.service.dto.LessonDTO;
import com.codemy.course.module.course.service.dto.SectionDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

/**
 * Service quản lý chương trình giảng dạy (chương và bài học) của khóa học.
 */
public interface CurriculumService {

    /**
     * Tạo mới một chương (section) trong khóa học.
     */
    SectionDTO createSection(Long courseId, SectionDTO dto);

    /**
     * Lấy danh sách chương của khóa học có phân trang.
     */
    Page<SectionDTO> findSections(Long courseId, Pageable pageable);

    /**
     * Cập nhật thông tin một chương theo ID.
     */
    SectionDTO updateSection(Long id, SectionDTO dto);

    /**
     * Xóa một chương theo ID.
     */
    void deleteSection(Long id);

    /**
     * Sắp xếp lại thứ tự các chương trong khóa học theo danh sách ID.
     */
    void reorderSections(Long courseId, List<Long> orderedIds);

    /**
     * Tạo mới một bài học trong chương.
     */
    LessonDTO createLesson(Long sectionId, LessonDTO dto);

    /**
     * Lấy danh sách bài học thuộc một chương có phân trang.
     */
    Page<LessonDTO> findLessons(Long sectionId, Pageable pageable);

    /**
     * Cập nhật thông tin một bài học theo ID.
     */
    LessonDTO updateLesson(Long id, LessonDTO dto);

    /**
     * Xóa một bài học theo ID.
     */
    void deleteLesson(Long id);

    /**
     * Sắp xếp lại thứ tự các bài học trong chương theo danh sách ID.
     */
    void reorderLessons(Long sectionId, List<Long> orderedIds);
}
