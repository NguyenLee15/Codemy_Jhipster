package com.codemy.course.module.shared.outbox;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

/**
 * Repository Spring Data JPA cho {@link OutboxEvent}.
 */
@Repository
public interface OutboxEventRepository extends JpaRepository<OutboxEvent, Long> {

    List<OutboxEvent> findAllByStatusAndNextRetryAtLessThanEqualOrderByCreatedDateAsc(
        OutboxStatus status,
        Instant now,
        Pageable pageable
    );

    long deleteByStatusAndCreatedDateBefore(OutboxStatus status, Instant cutoff);
}
