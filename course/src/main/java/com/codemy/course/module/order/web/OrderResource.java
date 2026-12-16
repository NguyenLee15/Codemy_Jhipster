package com.codemy.course.module.order.web;

import com.codemy.course.module.order.service.dto.CreateOrderRequest;
import com.codemy.course.module.order.service.dto.OrderDTO;
import com.codemy.course.module.order.service.dto.OrderSummaryDTO;
import com.codemy.course.module.order.web.facade.OrderApiFacade;
import com.codemy.course.security.AuthoritiesConstants;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import java.net.URISyntaxException;
import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
@Validated
public class OrderResource {

    private final OrderApiFacade orderApiFacade;

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<OrderDTO> createOrder(@Valid @RequestBody CreateOrderRequest request) throws URISyntaxException {
        return orderApiFacade.create(request);
    }

    @GetMapping
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<List<OrderDTO>> getAllOrders(Pageable pageable) {
        return orderApiFacade.allOrders(pageable);
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<OrderSummaryDTO> getOrderSummary() {
        return orderApiFacade.summary();
    }

    @GetMapping("/my")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<OrderDTO>> getMyOrders(Pageable pageable) {
        return orderApiFacade.myOrders(pageable);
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
