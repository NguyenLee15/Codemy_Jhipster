package com.codemy.course.module.course.repository;

import com.codemy.course.module.course.domain.CoursePromotion;
import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.domain.enumeration.PromotionStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

/**
 * Repository quản lý chiến dịch khuyến mãi khóa học ({@link CoursePromotion}).
 */
@Repository
public interface CoursePromotionRepository extends JpaRepository<CoursePromotion, Long> {

    /**
     * Lấy toàn bộ khuyến mãi phân trang (fetch sẵn {@code course} để tránh N+1).
     */
    @Override
    @NonNull
    @EntityGraph(attributePaths = "course")
    Page<CoursePromotion> findAll(@NonNull Pageable pageable);

    /**
     * Lấy khuyến mãi theo {@code courseId} phân trang (fetch sẵn {@code course}).
     */
    @EntityGraph(attributePaths = "course")
    Page<CoursePromotion> findAllByCourseId(Long courseId, Pageable pageable);

    /**
     * Lấy khuyến mãi đang hiệu lực hiển thị công khai cho khóa học đã xuất bản.
     */
    @EntityGraph(attributePaths = "course")
    @Query("SELECT p FROM CoursePromotion p WHERE p.course.id = :courseId AND p.course.status = :courseStatus " +
           "AND p.status = :promoStatus AND p.startAt <= :now AND (p.endAt IS NULL OR p.endAt >= :now)")
    Page<CoursePromotion> findPublicByCourseId(
        @Param("courseId") Long courseId,
        @Param("courseStatus") CourseStatus courseStatus,
        @Param("promoStatus") PromotionStatus promoStatus,
        @Param("now") Instant now,
        Pageable pageable
    );

    /**
     * Lấy danh sách khuyến mãi đang hiệu lực sắp xếp giảm dần theo phần trăm giảm giá.
     */
    @Query("SELECT p FROM CoursePromotion p WHERE p.course.id = :courseId AND p.status = :status " +
           "AND p.startAt <= :now AND (p.endAt IS NULL OR p.endAt >= :now) ORDER BY p.discountPercent DESC")
    List<CoursePromotion> findActivePromotions(
        @Param("courseId") Long courseId,
        @Param("status") PromotionStatus status,
        @Param("now") Instant now
    );

    /**
     * Lấy danh sách khuyến mãi đang hiệu lực theo tập {@code courseIds} (batch tránh N+1).
     */
    @EntityGraph(attributePaths = "course")
    @Query("SELECT p FROM CoursePromotion p WHERE p.course.id IN :courseIds AND p.status = :status " +
           "AND p.startAt <= :now AND (p.endAt IS NULL OR p.endAt >= :now) ORDER BY p.discountPercent DESC")
    List<CoursePromotion> findActivePromotionsByCourseIds(
        @Param("courseIds") Collection<Long> courseIds,
        @Param("status") PromotionStatus status,
        @Param("now") Instant now
    );
}
