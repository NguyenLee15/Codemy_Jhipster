package com.codemy.course.module.order.service;

import com.codemy.course.module.order.domain.Order;
import com.codemy.course.module.order.domain.Payment;
import com.codemy.course.module.order.domain.enumeration.PaymentMethod;
import com.codemy.course.module.order.domain.enumeration.PaymentStatus;
import com.codemy.course.module.order.policy.OrderAccessPolicy;
import com.codemy.course.module.order.repository.PaymentRepository;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import com.codemy.course.security.AuthoritiesConstants;
import com.codemy.course.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * Hỗ trợ xác thực người dùng, kiểm tra quyền truy cập đơn hàng và khởi tạo bản ghi thanh toán PayOS.
 */
@Component
@RequiredArgsConstructor
public class OrderAccessSupport {

    private final OrderAccessPolicy orderAccessPolicy;
    private final UserDirectoryPort userDirectoryPort;
    private final PaymentRepository paymentRepository;

    /**
     * Lấy ID người dùng hiện tại từ SecurityContext và UAA.
     */
    public Long resolveCurrentUserId(String entityName) {
        String login = SecurityUtils.getCurrentUserLogin()
            .orElseThrow(() -> new DomainAlertException("Vui lòng đăng nhập để tiếp tục", entityName, "unauthenticated"));
        UserBasicInfo user = userDirectoryPort.findByLogin(login)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy thông tin người dùng", entityName, "usernotfound"));
        return user.getId();
    }

    /**
     * Kiểm tra quyền xem/thao tác trên đơn hàng của người dùng hiện tại.
     */
    public void verifyOrderAccess(Order order, String entityName, String forbiddenMessage) {
        Long actorUserId = resolveCurrentUserId(entityName);
        boolean isAdmin = SecurityUtils.isCurrentUserInRole(AuthoritiesConstants.ADMIN);
        if (!orderAccessPolicy.canView(order, actorUserId, isAdmin)) {
            throw new DomainAlertException(forbiddenMessage, entityName, "forbidden");
        }
    }

    /**
     * Tìm bản ghi {@link Payment} PayOS hiện có theo đơn hàng hoặc khởi tạo mới ở trạng thái PENDING.
     */
    public Payment findOrInitPayOSPayment(Order order) {
        String idempotencyKey = "PAYOS:" + order.getOrderCode();
        return paymentRepository.findOneByIdempotencyKey(idempotencyKey)
            .orElseGet(() -> paymentRepository.findOneByOrderId(order.getId()).orElseGet(() -> {
                Payment p = new Payment();
                p.setOrder(order);
                p.setPaymentMethod(PaymentMethod.PAYOS);
                p.setStatus(PaymentStatus.PENDING);
                return p;
            }));
    }
}
