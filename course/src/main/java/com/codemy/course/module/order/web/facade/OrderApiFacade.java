package com.codemy.course.module.order.web.facade;

import com.codemy.course.module.order.domain.enumeration.OrderStatus;
import com.codemy.course.module.order.service.dto.CreateOrderRequest;
import com.codemy.course.module.order.service.dto.OrderDTO;
import com.codemy.course.module.order.service.dto.OrderSummaryDTO;
import com.codemy.course.module.order.usecase.CreateOrderUseCase;
import io.github.jhipster.web.util.PaginationUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.List;

@Component
@RequiredArgsConstructor
public class OrderApiFacade {

    private final CreateOrderUseCase createOrderUseCase;

    public ResponseEntity<OrderDTO> create(CreateOrderRequest request) throws URISyntaxException {
        OrderDTO result = createOrderUseCase.execute(request);
        return ResponseEntity.created(new URI("/api/orders/" + result.getOrderCode())).body(result);
    }

    public ResponseEntity<List<OrderDTO>> myOrders(OrderStatus status, Pageable pageable) {
        Page<OrderDTO> page = createOrderUseCase.findMyOrders(status, pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    public ResponseEntity<List<OrderDTO>> allOrders(Pageable pageable) {
        Page<OrderDTO> page = createOrderUseCase.findAllOrders(pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    public ResponseEntity<OrderSummaryDTO> summary() {
        return ResponseEntity.ok(createOrderUseCase.getOrderSummary());
    }

    public ResponseEntity<OrderDTO> getOne(String orderCode) {
        return ResponseEntity.ok(createOrderUseCase.getByOrderCode(orderCode));
    }

    public ResponseEntity<OrderDTO> cancel(String orderCode) {
        return ResponseEntity.ok(createOrderUseCase.cancelOrder(orderCode));
    }
}
