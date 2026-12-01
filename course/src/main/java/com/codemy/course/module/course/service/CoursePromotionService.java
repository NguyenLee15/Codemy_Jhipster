package com.codemy.course.module.course.service;

import com.codemy.course.module.course.domain.enumeration.PromotionStatus;
import com.codemy.course.module.course.service.dto.CoursePromotionDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Service quản lý chương trình khuyến mãi của khóa học.
 */
public interface CoursePromotionService {

    /**
     * Tạo mới một chương trình khuyến mãi cho khóa học.
     */
    CoursePromotionDTO create(Long courseId, CoursePromotionDTO dto);

    /**
     * Lấy danh sách khuyến mãi theo khóa học có phân trang.
     */
    Page<CoursePromotionDTO> findByCourse(Long courseId, Pageable pageable);

    /**
     * Lấy danh sách tất cả khuyến mãi có phân trang.
     */
    Page<CoursePromotionDTO> findAll(Pageable pageable);

    /**
     * Cập nhật trạng thái của chương trình khuyến mãi.
     */
    CoursePromotionDTO updateStatus(Long id, PromotionStatus status);

    /**
     * Xóa chương trình khuyến mãi theo ID.
     */
    void delete(Long id);
}
