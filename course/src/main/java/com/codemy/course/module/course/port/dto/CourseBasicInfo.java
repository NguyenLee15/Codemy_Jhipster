package com.codemy.course.module.course.port.dto;

import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

/**
 * Projection gọn nhẹ của Course được chia sẻ giữa các module qua {@link com.codemy.course.module.course.port.CourseQueryPort}.
 */
@Getter
@AllArgsConstructor
public class CourseBasicInfo {
    private final Long id;
    private final Long instructorId;
    private final String title;
    private final String slug;
    private final BigDecimal price;
    private final CourseStatus status;
    private final String thumbnailUrl;

    public CourseBasicInfo(Long id, Long instructorId, String title, String slug, BigDecimal price, CourseStatus status) {
        this(id, instructorId, title, slug, price, status, null);
    }
}
