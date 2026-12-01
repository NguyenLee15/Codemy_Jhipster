package com.codemy.course.module.course.port;

import java.math.BigDecimal;

/**
 * Port chỉ ghi do module {@code course} cung cấp để cập nhật thống kê dẫn xuất (tách biệt với {@link CourseQueryPort}).
 */
public interface CourseWritePort {
    void updateRatingStats(Long courseId, BigDecimal averageRating, int totalReviews);
}
