package com.codemy.course.module.course.service.dto;

import com.codemy.course.module.course.domain.enumeration.PromotionStatus;
import lombok.Data;

import javax.validation.constraints.DecimalMax;
import javax.validation.constraints.DecimalMin;
import javax.validation.constraints.Digits;
import javax.validation.constraints.NotNull;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.Instant;

@Data
public class CoursePromotionDTO implements Serializable {
    private Long id;

    @NotNull
    private Long courseId;
    private String courseTitle;

    @NotNull
    @DecimalMin("0.01")
    @DecimalMax("100.00")
    @Digits(integer = 3, fraction = 2)
    private BigDecimal discountPercent;

    @NotNull
    private Instant startAt;

    private Instant endAt;

    private PromotionStatus status = PromotionStatus.ACTIVE;
    private Instant createdAt;
}
