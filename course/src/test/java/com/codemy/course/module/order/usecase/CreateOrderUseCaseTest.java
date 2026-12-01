package com.codemy.course.module.order.usecase;

import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.port.CourseQueryPort;
import com.codemy.course.module.course.port.dto.CourseBasicInfo;
import com.codemy.course.module.learning.port.EnrollmentQueryPort;
import com.codemy.course.module.order.domain.Order;
import com.codemy.course.module.order.mapper.OrderDtoMapper;
import com.codemy.course.module.order.policy.OrderAccessPolicy;
import com.codemy.course.module.order.repository.OrderRepository;
import com.codemy.course.module.order.service.dto.CreateOrderRequest;
import com.codemy.course.module.order.service.dto.OrderDTO;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CreateOrderUseCaseTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private CourseQueryPort courseQueryPort;

    @Mock
    private EnrollmentQueryPort enrollmentQueryPort;

    @Mock
    private UserDirectoryPort userDirectoryPort;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private CreateOrderUseCase buildUseCase() {
        return new CreateOrderUseCase(
            orderRepository,
            courseQueryPort,
            enrollmentQueryPort,
            userDirectoryPort,
            new OrderAccessPolicy(),
            new OrderDtoMapper()
        );
    }

    @Test
    void should_rejectOrder_when_userAlreadyEnrolled() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("learner1", "pw"));
        UserBasicInfo user = new UserBasicInfo(5L, "learner1", "L", "1", "l1@codemy.dev", Collections.emptySet());
        CourseBasicInfo course = new CourseBasicInfo(10L, 1L, "Java", "java", new BigDecimal("500000"), CourseStatus.PUBLISHED);

        when(userDirectoryPort.findByLogin("learner1")).thenReturn(Optional.of(user));
        when(courseQueryPort.findById(10L)).thenReturn(Optional.of(course));
        when(enrollmentQueryPort.hasCourseAccess(5L, 10L)).thenReturn(true);

        CreateOrderRequest req = new CreateOrderRequest();
        req.setCourseIds(Collections.singletonList(10L));

        assertThatThrownBy(() -> buildUseCase().execute(req))
            .isInstanceOf(DomainAlertException.class);
        verify(orderRepository, never()).save(any());
    }

    @Test
    void should_applyDiscountedPriceSnapshot_when_promotionActive() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("learner1", "pw"));
        UserBasicInfo user = new UserBasicInfo(5L, "learner1", "L", "1", "l1@codemy.dev", Collections.emptySet());
        CourseBasicInfo course = new CourseBasicInfo(10L, 1L, "Java", "java", new BigDecimal("1000.00"), CourseStatus.PUBLISHED);

        when(userDirectoryPort.findByLogin("learner1")).thenReturn(Optional.of(user));
        when(courseQueryPort.findById(10L)).thenReturn(Optional.of(course));
        when(enrollmentQueryPort.hasCourseAccess(5L, 10L)).thenReturn(false);
        when(courseQueryPort.findEffectivePrice(10L)).thenReturn(Optional.of(new BigDecimal("800.00")));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        CreateOrderRequest req = new CreateOrderRequest();
        req.setCourseIds(Collections.singletonList(10L));

        OrderDTO result = buildUseCase().execute(req);

        assertThat(result.getTotalAmount()).isEqualByComparingTo("1000.00");
        assertThat(result.getDiscountAmount()).isEqualByComparingTo("200.00");
        assertThat(result.getFinalAmount()).isEqualByComparingTo("800.00");
        assertThat(result.getItems()).hasSize(1);
    }
}
