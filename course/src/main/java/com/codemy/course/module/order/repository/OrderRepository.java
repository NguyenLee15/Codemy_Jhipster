package com.codemy.course.module.order.repository;

import com.codemy.course.module.order.domain.Order;
import com.codemy.course.module.order.domain.enumeration.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import javax.persistence.LockModeType;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    @Override
    @EntityGraph(attributePaths = "items")
    Page<Order> findAll(Pageable pageable);

    @EntityGraph(attributePaths = "items")
    Optional<Order> findOneWithItemsByOrderCode(String orderCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Order o WHERE o.orderCode = :orderCode")
    Optional<Order> findOneByOrderCodeForUpdate(@Param("orderCode") String orderCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Order o WHERE o.id = :id")
    Optional<Order> findOneByIdForUpdate(@Param("id") Long id);

    @EntityGraph(attributePaths = "items")
    Optional<Order> findOneWithItemsById(Long id);

    @EntityGraph(attributePaths = "items")
    Page<Order> findAllByUserIdOrderByCreatedDateDesc(Long userId, Pageable pageable);

    @EntityGraph(attributePaths = "items")
    Page<Order> findAllByUserIdAndStatusOrderByCreatedDateDesc(Long userId, OrderStatus status, Pageable pageable);

    List<Order> findAllByStatusAndExpiredAtBefore(OrderStatus status, Instant now, Pageable pageable);

    @Modifying
    @Query("UPDATE Order o SET o.status = :cancelled, o.version = o.version + 1 WHERE o.status = :pending AND o.expiredAt < :now")
    int cancelExpiredOrders(
        @Param("pending") OrderStatus pending,
        @Param("cancelled") OrderStatus cancelled,
        @Param("now") Instant now
    );

    @Query("SELECT COALESCE(SUM(o.finalAmount), 0) FROM Order o WHERE o.status = :status")
    BigDecimal sumFinalAmountByStatus(@Param("status") OrderStatus status);
}
