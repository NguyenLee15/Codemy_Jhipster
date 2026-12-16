package com.codemy.course.module.order.usecase;

import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.port.CourseQueryPort;
import com.codemy.course.module.course.port.dto.CourseBasicInfo;
import com.codemy.course.module.learning.port.EnrollmentQueryPort;
import com.codemy.course.module.order.domain.Order;
import com.codemy.course.module.order.domain.OrderItem;
import com.codemy.course.module.order.domain.Payment;
import com.codemy.course.module.order.domain.enumeration.OrderStatus;
import com.codemy.course.module.order.mapper.OrderDtoMapper;
import com.codemy.course.module.order.policy.OrderAccessPolicy;
import com.codemy.course.module.order.repository.OrderRepository;
import com.codemy.course.module.order.repository.PaymentRepository;
import com.codemy.course.module.order.service.dto.CreateOrderRequest;
import com.codemy.course.module.order.service.dto.OrderDTO;
import com.codemy.course.module.order.service.dto.OrderSummaryDTO;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import com.codemy.course.security.AuthoritiesConstants;
import com.codemy.course.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class CreateOrderUseCase {

    private static final String ENTITY_NAME = "order";

    private final OrderRepository orderRepository;
    private final CourseQueryPort courseQueryPort;
    private final EnrollmentQueryPort enrollmentQueryPort;
    private final UserDirectoryPort userDirectoryPort;
    private final OrderAccessPolicy orderAccessPolicy;
    private final OrderDtoMapper orderDtoMapper;
    private PaymentRepository paymentRepository;

    @Autowired(required = false)
    void setPaymentRepository(PaymentRepository paymentRepository) {
        this.paymentRepository = paymentRepository;
    }

    @Transactional
    public OrderDTO execute(CreateOrderRequest request) {
        UserBasicInfo user = resolveCurrentUser();
        Set<Long> uniqueCourseIds = new LinkedHashSet<>(request.getCourseIds());

        Order order = new Order();
        order.setOrderCode("ORD-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase());
        order.setUserId(user.getId());
        order.setStatus(OrderStatus.PENDING);
        order.setExpiredAt(Instant.now().plus(15, ChronoUnit.MINUTES));

        BigDecimal totalAmount = BigDecimal.ZERO;
        BigDecimal totalDiscount = BigDecimal.ZERO;
        BigDecimal finalAmount = BigDecimal.ZERO;

        for (Long courseId : uniqueCourseIds) {
            CourseBasicInfo course = courseQueryPort.findById(courseId)
                .orElseThrow(() -> new DomainAlertException("Không tìm thấy khóa học", ENTITY_NAME, "coursenotfound"));
            if (course.getStatus() != CourseStatus.PUBLISHED) {
                throw new DomainAlertException("Khóa học chưa được xuất bản", ENTITY_NAME, "coursenotpublished");
            }
            if (enrollmentQueryPort.hasCourseAccess(user.getId(), courseId)) {
                throw new DomainAlertException("Bạn đã đăng ký khóa học này rồi", ENTITY_NAME, "alreadyenrolled");
            }

            BigDecimal originalPrice = course.getPrice() != null ? course.getPrice() : BigDecimal.ZERO;
            BigDecimal effectivePrice = courseQueryPort.findEffectivePrice(courseId).orElse(originalPrice);
            BigDecimal discountAmount = originalPrice.subtract(effectivePrice).max(BigDecimal.ZERO);
            BigDecimal discountPercent = originalPrice.compareTo(BigDecimal.ZERO) > 0
                ? discountAmount.multiply(BigDecimal.valueOf(100)).divide(originalPrice, 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

            OrderItem item = new OrderItem();
            item.setCourseId(courseId);
            item.setCourseTitleSnapshot(course.getTitle());
            item.setOriginalPrice(originalPrice);
            item.setDiscountPercent(discountPercent);
            item.setDiscountAmount(discountAmount);
            item.setFinalPrice(effectivePrice);
            order.addItem(item);

            totalAmount = totalAmount.add(originalPrice);
            totalDiscount = totalDiscount.add(discountAmount);
            finalAmount = finalAmount.add(effectivePrice);
        }

        order.setTotalAmount(totalAmount);
        order.setDiscountAmount(totalDiscount);
        order.setFinalAmount(finalAmount);

        return orderDtoMapper.toDto(orderRepository.save(order));
    }

    @Transactional(readOnly = true)
    public Page<OrderDTO> findMyOrders(Pageable pageable) {
        return findMyOrders(null, pageable);
    }

    @Transactional(readOnly = true)
    public Page<OrderDTO> findMyOrders(OrderStatus status, Pageable pageable) {
        UserBasicInfo user = resolveCurrentUser();
        Page<Order> page = status != null
            ? orderRepository.findAllByUserIdAndStatusOrderByCreatedDateDesc(user.getId(), status, pageable)
            : orderRepository.findAllByUserIdOrderByCreatedDateDesc(user.getId(), pageable);
        return page.map(orderDtoMapper::toDto);
    }

    @Transactional(readOnly = true)
    public Page<OrderDTO> findAllOrders(Pageable pageable) {
        return orderRepository.findAll(pageable).map(orderDtoMapper::toDto);
    }

    @Transactional(readOnly = true)
    public OrderSummaryDTO getOrderSummary() {
        long totalOrders = orderRepository.count();
        BigDecimal totalRevenue = orderRepository.sumFinalAmountByStatus(OrderStatus.PAID);
        return new OrderSummaryDTO(totalOrders, totalRevenue != null ? totalRevenue : BigDecimal.ZERO);
    }

    @Transactional(readOnly = true)
    public OrderDTO getByOrderCode(String orderCode) {
        UserBasicInfo user = resolveCurrentUser();
        boolean isAdmin = SecurityUtils.isCurrentUserInRole(AuthoritiesConstants.ADMIN);

        Order order = orderRepository.findOneWithItemsByOrderCode(orderCode)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy đơn hàng", ENTITY_NAME, "ordernotfound"));

        if (!orderAccessPolicy.canView(order, user.getId(), isAdmin)) {
            throw new DomainAlertException("Bạn không có quyền xem đơn hàng này", ENTITY_NAME, "forbidden");
        }
        Instant paidAt = null;
        if (order.getStatus() == OrderStatus.PAID) {
            paidAt = paymentRepository != null
                ? paymentRepository.findOneByOrderId(order.getId()).map(Payment::getPaidAt).orElse(order.getLastModifiedDate())
                : order.getLastModifiedDate();
        }
        return orderDtoMapper.toDto(order, paidAt);
    }

    @Transactional
    public OrderDTO cancelOrder(String orderCode) {
        UserBasicInfo user = resolveCurrentUser();
        boolean isAdmin = SecurityUtils.isCurrentUserInRole(AuthoritiesConstants.ADMIN);

        Order order = orderRepository.findOneWithItemsByOrderCode(orderCode)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy đơn hàng", ENTITY_NAME, "notfound"));

        if (!orderAccessPolicy.canView(order, user.getId(), isAdmin)) {
            throw new DomainAlertException("Bạn không có quyền hủy đơn hàng này", ENTITY_NAME, "forbidden");
        }
        if (order.getStatus() != OrderStatus.PENDING) {
            throw new DomainAlertException("Chỉ có thể hủy đơn hàng đang chờ thanh toán", ENTITY_NAME, "cannotcancel");
        }
        order.setStatus(OrderStatus.CANCELLED);
        Order saved = orderRepository.save(order);
        return orderDtoMapper.toDto(saved, null);
    }

    private UserBasicInfo resolveCurrentUser() {
        String login = SecurityUtils.getCurrentUserLogin()
            .orElseThrow(() -> new DomainAlertException("Vui lòng đăng nhập để tiếp tục", ENTITY_NAME, "unauthenticated"));
        return userDirectoryPort.findByLogin(login)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy thông tin người dùng", ENTITY_NAME, "usernotfound"));
    }
}
