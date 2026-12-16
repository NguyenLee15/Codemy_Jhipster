package com.codemy.course.module.course.service;

import com.codemy.course.module.course.service.dto.CategoryDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Optional;

/**
 * Service quản lý danh mục khóa học.
 */
public interface CategoryService {

    /**
     * Lưu mới hoặc cập nhật thông tin danh mục khóa học.
     */
    CategoryDTO save(CategoryDTO dto);

    /**
     * Lấy danh sách tất cả danh mục có phân trang.
     */
    Page<CategoryDTO> findAll(Pageable pageable);

    /**
     * Tìm thông tin chi tiết một danh mục theo ID.
     */
    Optional<CategoryDTO> findOne(Long id);

    /**
     * Xóa mềm danh mục theo ID.
     */
    void delete(Long id);
}
