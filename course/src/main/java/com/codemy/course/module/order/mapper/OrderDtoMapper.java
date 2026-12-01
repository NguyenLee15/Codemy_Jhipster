package com.codemy.course.module.order.mapper;

import com.codemy.course.module.order.domain.Order;
import com.codemy.course.module.order.domain.OrderItem;
import com.codemy.course.module.order.service.dto.OrderDTO;
import com.codemy.course.module.order.service.dto.OrderItemDTO;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

@Component
public class OrderDtoMapper {

    public OrderDTO toDto(Order order) {
        return toDto(order, null);
    }

    public OrderDTO toDto(Order order, Instant paidAt) {
        List<OrderItemDTO> itemDtos = order.getItems().stream()
            .map(this::toItemDto)
            .collect(Collectors.toList());
        return new OrderDTO(
            order.getId(),
            order.getOrderCode(),
            order.getUserId(),
            order.getTotalAmount(),
            order.getDiscountAmount(),
            order.getFinalAmount(),
            order.getStatus(),
            order.getExpiredAt(),
            order.getCreatedDate(),
            paidAt,
            itemDtos
        );
    }

    private OrderItemDTO toItemDto(OrderItem item) {
        return new OrderItemDTO(
            item.getId(),
            item.getCourseId(),
            item.getCourseTitleSnapshot(),
            item.getOriginalPrice(),
            item.getDiscountPercent(),
            item.getDiscountAmount(),
            item.getFinalPrice()
        );
    }
}
