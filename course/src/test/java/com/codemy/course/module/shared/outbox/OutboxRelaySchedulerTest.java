package com.codemy.course.module.shared.outbox;

import com.codemy.course.config.CorrelationIdFilter;
import com.codemy.course.module.shared.event.OrderPaidEvent;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.slf4j.MDC;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Pageable;

import java.time.Instant;
import java.util.Collections;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OutboxRelaySchedulerTest {

    @Mock
    private OutboxEventRepository outboxEventRepository;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    @Mock
    private ObjectProvider<io.micrometer.core.instrument.MeterRegistry> meterRegistryProvider;

    private ObjectMapper objectMapper;
    private SimpleMeterRegistry meterRegistry;
    private OutboxRelayScheduler scheduler;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        meterRegistry = new SimpleMeterRegistry();
        when(meterRegistryProvider.getIfAvailable()).thenReturn(meterRegistry);
        scheduler = new OutboxRelayScheduler(outboxEventRepository, objectMapper, eventPublisher);
        scheduler.setMeterRegistry(meterRegistryProvider);
    }

    @Test
    void should_publishAndMarkPublishedWithCorrelationId_when_pendingEventValid() throws Exception {
        OrderPaidEvent domainEvent = new OrderPaidEvent(10L, "ORD-10", 5L, Collections.singletonList(99L));
        OutboxEvent outbox = new OutboxEvent();
        outbox.setId(1L);
        outbox.setAggregateType("Order");
        outbox.setAggregateId("10");
        outbox.setEventType(OrderPaidEvent.class.getName());
        outbox.setPayload(objectMapper.writeValueAsString(domainEvent));
        outbox.setCorrelationId("corr-outbox-123");
        outbox.setStatus(OutboxStatus.PENDING);

        when(outboxEventRepository.findAllByStatusAndNextRetryAtLessThanEqualOrderByCreatedDateAsc(
            eq(OutboxStatus.PENDING),
            any(Instant.class),
            any(Pageable.class)
        )).thenReturn(Collections.singletonList(outbox));

        doAnswer(invocation -> {
            assertThat(MDC.get(CorrelationIdFilter.MDC_KEY)).isEqualTo("corr-outbox-123");
            return null;
        }).when(eventPublisher).publishEvent(any(OrderPaidEvent.class));

        scheduler.relayPendingEvents();

        assertThat(outbox.getStatus()).isEqualTo(OutboxStatus.PUBLISHED);
        assertThat(outbox.getPublishedAt()).isNotNull();
        assertThat(MDC.get(CorrelationIdFilter.MDC_KEY)).isNull();
        verify(outboxEventRepository).save(outbox);
        assertThat(meterRegistry.counter("codemy_outbox_relay_total", "result", "published").count()).isEqualTo(1.0);
    }

    @Test
    void should_incrementRetryAndScheduleBackoff_when_listenerThrowsBeforeMaxRetries() throws Exception {
        OrderPaidEvent domainEvent = new OrderPaidEvent(11L, "ORD-11", 6L, Collections.singletonList(100L));
        OutboxEvent outbox = new OutboxEvent();
        outbox.setId(2L);
        outbox.setEventType(OrderPaidEvent.class.getName());
        outbox.setPayload(objectMapper.writeValueAsString(domainEvent));
        outbox.setStatus(OutboxStatus.PENDING);
        outbox.setRetryCount(0);

        when(outboxEventRepository.findAllByStatusAndNextRetryAtLessThanEqualOrderByCreatedDateAsc(
            eq(OutboxStatus.PENDING),
            any(Instant.class),
            any(Pageable.class)
        )).thenReturn(Collections.singletonList(outbox));
        doThrow(new RuntimeException("transient failure")).when(eventPublisher).publishEvent(any(Object.class));

        Instant before = Instant.now();
        scheduler.relayPendingEvents();

        assertThat(outbox.getStatus()).isEqualTo(OutboxStatus.PENDING);
        assertThat(outbox.getRetryCount()).isEqualTo(1);
        assertThat(outbox.getNextRetryAt()).isAfter(before.plusSeconds(5));
        assertThat(outbox.getLastError()).contains("transient failure");
        assertThat(meterRegistry.counter("codemy_outbox_relay_total", "result", "retry").count()).isEqualTo(1.0);
    }

    @Test
    void should_markDead_when_maxRetriesReached() throws Exception {
        OrderPaidEvent domainEvent = new OrderPaidEvent(12L, "ORD-12", 7L, Collections.singletonList(101L));
        OutboxEvent outbox = new OutboxEvent();
        outbox.setId(3L);
        outbox.setEventType(OrderPaidEvent.class.getName());
        outbox.setPayload(objectMapper.writeValueAsString(domainEvent));
        outbox.setStatus(OutboxStatus.PENDING);
        outbox.setRetryCount(4);

        when(outboxEventRepository.findAllByStatusAndNextRetryAtLessThanEqualOrderByCreatedDateAsc(
            eq(OutboxStatus.PENDING),
            any(Instant.class),
            any(Pageable.class)
        )).thenReturn(Collections.singletonList(outbox));
        doThrow(new RuntimeException("permanent failure")).when(eventPublisher).publishEvent(any(Object.class));

        scheduler.relayPendingEvents();

        assertThat(outbox.getStatus()).isEqualTo(OutboxStatus.DEAD);
        assertThat(outbox.getRetryCount()).isEqualTo(5);
        assertThat(meterRegistry.counter("codemy_outbox_relay_total", "result", "dead").count()).isEqualTo(1.0);
    }

    @Test
    void should_deleteExpiredPublishedAndDeadEvents_when_cleanupRuns() {
        when(outboxEventRepository.deleteByStatusAndCreatedDateBefore(eq(OutboxStatus.PUBLISHED), any(Instant.class)))
            .thenReturn(3L);
        when(outboxEventRepository.deleteByStatusAndCreatedDateBefore(eq(OutboxStatus.DEAD), any(Instant.class)))
            .thenReturn(1L);

        scheduler.cleanupOldEvents();

        verify(outboxEventRepository).deleteByStatusAndCreatedDateBefore(eq(OutboxStatus.PUBLISHED), any(Instant.class));
        verify(outboxEventRepository).deleteByStatusAndCreatedDateBefore(eq(OutboxStatus.DEAD), any(Instant.class));
    }
}
