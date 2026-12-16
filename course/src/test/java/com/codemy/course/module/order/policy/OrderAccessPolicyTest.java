package com.codemy.course.module.order.policy;

import com.codemy.course.module.order.domain.Order;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class OrderAccessPolicyTest {

    private final OrderAccessPolicy policy = new OrderAccessPolicy();

    @Test
    void should_allowOwnerAndAdmin_and_denyOthersOrNullOrder() {
        Order order = new Order();
        order.setUserId(10L);

        assertThat(policy.canView(order, 10L, false)).isTrue();
        assertThat(policy.canView(order, 99L, true)).isTrue();
        assertThat(policy.canView(order, 99L, false)).isFalse();
        assertThat(policy.canView(order, null, false)).isFalse();
        assertThat(policy.canView(null, 10L, true)).isFalse();
    }
}
