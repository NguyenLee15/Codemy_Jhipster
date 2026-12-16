package com.codemy.course.module.order.policy;

import com.codemy.course.module.order.domain.Order;
import org.springframework.stereotype.Component;

import java.util.Objects;

/**
 * Chính sách phân quyền domain thuần túy cho Order — không inject Repository, không phụ thuộc HTTP context.
 */
@Component
public class OrderAccessPolicy {

    public boolean canView(Order order, Long actorUserId, boolean isAdmin) {
        if (order == null) {
            return false;
        }
        if (isAdmin) {
            return true;
        }
        return actorUserId != null && Objects.equals(order.getUserId(), actorUserId);
    }
}
