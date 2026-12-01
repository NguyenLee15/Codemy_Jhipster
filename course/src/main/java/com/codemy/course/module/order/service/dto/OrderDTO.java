package com.codemy.course.module.order.service.dto;

import com.codemy.course.module.order.domain.enumeration.OrderStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Getter
@AllArgsConstructor
public class OrderDTO implements Serializable {
    private final Long id;
    private final String orderCode;
    private final Long userId;
    private final BigDecimal totalAmount;
    private final BigDecimal discountAmount;
    private final BigDecimal finalAmount;
    private final OrderStatus status;
    private final Instant expiredAt;
    private final Instant createdAt;
    private final Instant paidAt;
    private final List<OrderItemDTO> items;

}
