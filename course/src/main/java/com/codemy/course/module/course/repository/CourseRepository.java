package com.codemy.course.module.course.repository;

import com.codemy.course.module.course.domain.Course;
import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.Optional;

/**
 * Repository quản lý khóa học ({@link Course}).
 */
@Repository
public interface CourseRepository extends JpaRepository<Course, Long> {

    @Override
    @EntityGraph(attributePaths = "category")
    Page<Course> findAll(Pageable pageable);

    /**
     * Lấy danh sách khóa học theo trạng thái (kèm thông tin danh mục).
     */
    @EntityGraph(attributePaths = "category")
    Page<Course> findAllByStatus(CourseStatus status, Pageable pageable);

    /**
     * Lấy chi tiết khóa học theo ID (kèm thông tin danh mục).
     */
    @EntityGraph(attributePaths = "category")
    Optional<Course> findOneWithCategoryById(Long id);

    /**
     * Lấy chi tiết khóa học theo slug (kèm thông tin danh mục).
     */
    @EntityGraph(attributePaths = "category")
    Optional<Course> findOneWithCategoryBySlug(String slug);

    /**
     * Kiểm tra slug khóa học đã tồn tại hay chưa.
     */
    boolean existsBySlug(String slug);

    /**
     * Kiểm tra slug đã tồn tại ở khóa học khác ID hiện tại hay chưa.
     */
    boolean existsBySlugAndIdNot(String slug, Long id);

    /**
     * Cập nhật trực tiếp điểm đánh giá trung bình và tổng số đánh giá, tránh đụng {@code @Version}.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Course c SET c.averageRating = :avg, c.totalReviews = :total WHERE c.id = :id")
    void updateRatingStats(@Param("id") Long id, @Param("avg") BigDecimal avg, @Param("total") int total);
}
