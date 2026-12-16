package com.codemy.course.module.course.service;

import com.codemy.course.module.course.domain.enumeration.CourseLevel;
import com.codemy.course.module.course.service.dto.CourseDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Optional;

/**
 * Service quản lý thông tin khóa học.
 */
public interface CourseService {

    /**
     * Lưu mới hoặc cập nhật thông tin khóa học.
     */
    CourseDTO save(CourseDTO dto);

    /**
     * Lấy danh sách các khóa học đã xuất bản có phân trang.
     */
    Page<CourseDTO> findPublished(Pageable pageable);

    /**
     * Tìm kiếm & lọc danh sách khóa học đã xuất bản có phân trang.
     */
    Page<CourseDTO> findPublished(
        String keyword,
        Long categoryId,
        String categorySlug,
        CourseLevel level,
        Boolean free,
        Pageable pageable
    );

    /**
     * Lấy danh sách tất cả khóa học (bao gồm DRAFT/ARCHIVED) cho quản trị viên.
     */
    Page<CourseDTO> findAll(Pageable pageable);

    /**
     * Xóa mềm khóa học theo ID.
     */
    void delete(Long id);

    /**
     * Tìm thông tin chi tiết một khóa học theo ID.
     */
    Optional<CourseDTO> findOne(Long id);

    /**
     * Tìm thông tin chi tiết một khóa học theo slug.
     */
    Optional<CourseDTO> findOneBySlug(String slug);
}
