package com.codemy.course.module.order.repository;

import com.codemy.course.module.order.domain.Payment;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    @EntityGraph(attributePaths = "order")
    Optional<Payment> findOneByIdempotencyKey(String idempotencyKey);

    @EntityGraph(attributePaths = "order")
    Optional<Payment> findOneByOrderId(Long orderId);
}
