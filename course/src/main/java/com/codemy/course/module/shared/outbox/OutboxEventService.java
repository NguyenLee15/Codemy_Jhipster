package com.codemy.course.module.shared.outbox;

import com.codemy.course.config.CorrelationIdFilter;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.MDC;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

/**
 * Đưa domain event vào bảng {@code outbox_event} trong cùng transaction của bên gọi.
 */
@Service
public class OutboxEventService {

    private final OutboxEventRepository outboxEventRepository;
    private final ObjectMapper objectMapper;

    public OutboxEventService(OutboxEventRepository outboxEventRepository, ObjectMapper objectMapper) {
        this.outboxEventRepository = outboxEventRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void enqueue(String aggregateType, String aggregateId, Object event) {
        OutboxEvent record = new OutboxEvent();
        record.setAggregateType(aggregateType);
        record.setAggregateId(aggregateId);
        record.setEventType(event.getClass().getName());
        record.setPayload(serialize(event));
        record.setCorrelationId(MDC.get(CorrelationIdFilter.MDC_KEY));
        record.setStatus(OutboxStatus.PENDING);
        record.setRetryCount(0);
        Instant now = Instant.now();
        record.setNextRetryAt(now);
        record.setCreatedDate(now);
        outboxEventRepository.save(record);
    }

    private String serialize(Object event) {
        try {
            return objectMapper.writeValueAsString(event);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Failed to serialize outbox event " + event.getClass().getName(), ex);
        }
    }
}
