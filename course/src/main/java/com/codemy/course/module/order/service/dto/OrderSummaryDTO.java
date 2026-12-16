package com.codemy.course.module.order.service.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class OrderSummaryDTO {
    private final long totalOrders;
    private final BigDecimal totalRevenue;
}
