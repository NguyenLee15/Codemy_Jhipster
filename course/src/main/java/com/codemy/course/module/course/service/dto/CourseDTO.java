package com.codemy.course.module.course.service.dto;

import com.codemy.course.module.course.domain.enumeration.CourseLevel;
import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import lombok.Data;

import javax.validation.constraints.DecimalMin;
import javax.validation.constraints.Digits;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;
import java.io.Serializable;
import java.math.BigDecimal;

@Data
public class CourseDTO implements Serializable {

    private Long id;

    private Long instructorId;

    @NotNull
    private Long categoryId;

    private String categoryName;

    @NotBlank
    @Size(max = 200)
    private String title;

    @NotBlank
    @Size(max = 250)
    private String slug;

    @Size(max = 255)
    private String subtitle;

    private String description;

    @NotNull
    @DecimalMin("0.00")
    @Digits(integer = 13, fraction = 2)
    private BigDecimal price = BigDecimal.ZERO;

    @NotNull
    private CourseLevel level = CourseLevel.ALL_LEVELS;

    private CourseStatus status = CourseStatus.DRAFT;

    @Size(max = 2048)
    private String thumbnailUrl;

    private Integer totalDurationSeconds = 0;

    private BigDecimal averageRating = BigDecimal.ZERO;

    private Integer totalReviews = 0;

    private Long studentCount = 0L;

    private BigDecimal salePrice;

    private Integer discountPercent;

    private Long version;
}
