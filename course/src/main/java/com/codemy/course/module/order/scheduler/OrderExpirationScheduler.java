package com.codemy.course.module.order.scheduler;

import com.codemy.course.module.order.domain.Order;
import com.codemy.course.module.order.domain.enumeration.OrderStatus;
import com.codemy.course.module.order.repository.OrderRepository;
import io.micrometer.core.instrument.MeterRegistry;
import lombok.extern.slf4j.Slf4j;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Hủy các đơn hàng PENDING đã hết hạn theo từng lô giới hạn, được bảo vệ bởi ShedLock.
 */
@Slf4j
@Component
public class OrderExpirationScheduler {

    private static final int BATCH_SIZE = 100;

    private final OrderRepository orderRepository;
    private MeterRegistry meterRegistry;

    public OrderExpirationScheduler(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @Autowired(required = false)
    void setMeterRegistry(ObjectProvider<MeterRegistry> provider) {
        this.meterRegistry = provider != null ? provider.getIfAvailable() : null;
    }

    @Scheduled(fixedDelayString = "60000")
    @SchedulerLock(name = "cancelExpiredOrders", lockAtMostFor = "PT5M", lockAtLeastFor = "PT30S")
    @Transactional
    public void cancelExpiredOrders() {
        List<Order> expired = orderRepository.findAllByStatusAndExpiredAtBefore(
            OrderStatus.PENDING,
            Instant.now(),
            PageRequest.of(0, BATCH_SIZE)
        );
        if (expired.isEmpty()) {
            return;
        }
        for (Order order : expired) {
            order.setStatus(OrderStatus.CANCELLED);
        }
        orderRepository.saveAll(expired);
        if (meterRegistry != null) {
            meterRegistry.counter("codemy_order_expired_total").increment(expired.size());
        }
        log.info("Cancelled {} expired PENDING orders", expired.size());
    }
}
