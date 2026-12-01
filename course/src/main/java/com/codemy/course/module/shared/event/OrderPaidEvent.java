package com.codemy.course.module.shared.event;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Getter;

import java.util.List;

/**
 * Domain event phát ra sau khi thanh toán Order commit thành công.
 */
@Getter
public class OrderPaidEvent {
    private final Long orderId;
    private final String orderCode;
    private final Long userId;
    private final List<Long> courseIds;

    @JsonCreator
    public OrderPaidEvent(
        @JsonProperty("orderId") Long orderId,
        @JsonProperty("orderCode") String orderCode,
        @JsonProperty("userId") Long userId,
        @JsonProperty("courseIds") List<Long> courseIds
    ) {
        this.orderId = orderId;
        this.orderCode = orderCode;
        this.userId = userId;
        this.courseIds = courseIds;
    }
}
