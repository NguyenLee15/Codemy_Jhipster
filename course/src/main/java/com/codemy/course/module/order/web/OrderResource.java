package com.codemy.course.module.order.web;

import com.codemy.course.module.order.domain.enumeration.OrderStatus;
import com.codemy.course.module.order.service.dto.CreateOrderRequest;
import com.codemy.course.module.order.service.dto.OrderDTO;
import com.codemy.course.module.order.service.dto.OrderSummaryDTO;
import com.codemy.course.module.order.web.facade.OrderApiFacade;
import com.codemy.course.security.AuthoritiesConstants;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import java.net.URISyntaxException;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
@Validated
public class OrderResource {

    private static final Set<String> ALLOWED_ORDERED_PROPERTIES = Collections.unmodifiableSet(
        new HashSet<>(Arrays.asList("id", "createdDate", "finalAmount", "status", "orderCode"))
    );

    private final OrderApiFacade orderApiFacade;

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<OrderDTO> createOrder(@Valid @RequestBody CreateOrderRequest request) throws URISyntaxException {
        return orderApiFacade.create(request);
    }

    @GetMapping
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<List<OrderDTO>> getAllOrders(Pageable pageable) {
        if (!onlyContainsAllowedProperties(pageable)) {
            return ResponseEntity.badRequest().build();
        }
        return orderApiFacade.allOrders(pageable);
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<OrderSummaryDTO> getOrderSummary() {
        return orderApiFacade.summary();
    }

    @GetMapping("/my")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<OrderDTO>> getMyOrders(
        Pageable pageable,
        @RequestParam(required = false) OrderStatus status
    ) {
        if (!onlyContainsAllowedProperties(pageable)) {
            return ResponseEntity.badRequest().build();
        }
        return orderApiFacade.myOrders(status, pageable);
    }

    private boolean onlyContainsAllowedProperties(Pageable pageable) {
        return pageable.getSort().stream()
            .map(Sort.Order::getProperty)
            .allMatch(ALLOWED_ORDERED_PROPERTIES::contains);
    }

    @GetMapping("/{orderCode}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<OrderDTO> getOrder(@PathVariable @NotBlank String orderCode) {
        return orderApiFacade.getOne(orderCode);
    }

    @PutMapping("/{orderCode}/cancel")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<OrderDTO> cancelOrder(@PathVariable @NotBlank String orderCode) {
        return orderApiFacade.cancel(orderCode);
    }
}
