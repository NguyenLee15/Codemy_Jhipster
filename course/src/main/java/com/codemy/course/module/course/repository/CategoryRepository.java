package com.codemy.course.module.course.repository;

import com.codemy.course.module.course.domain.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository quản lý danh mục khóa học ({@link Category}).
 */
@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {

    /**
     * Tìm danh mục theo slug.
     */
    Optional<Category> findOneBySlug(String slug);

    /**
     * Kiểm tra slug đã tồn tại ở danh mục khác ID hiện tại hay chưa.
     */
    boolean existsBySlugAndIdNot(String slug, Long id);
}
