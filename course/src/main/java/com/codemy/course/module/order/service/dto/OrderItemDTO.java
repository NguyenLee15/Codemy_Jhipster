package com.codemy.course.module.order.service.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.io.Serializable;
import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class OrderItemDTO implements Serializable {
    private final Long id;
    private final Long courseId;
    private final String courseTitleSnapshot;
    private final BigDecimal originalPrice;
    private final BigDecimal discountPercent;
    private final BigDecimal discountAmount;
    private final BigDecimal finalPrice;
}
