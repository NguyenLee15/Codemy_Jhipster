package com.codemy.course.module.shared.outbox;

import com.codemy.course.config.CorrelationIdFilter;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.micrometer.core.instrument.MeterRegistry;
import lombok.extern.slf4j.Slf4j;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.slf4j.MDC;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * Chuyển tiếp các sự kiện outbox đang chờ tới Spring {@link ApplicationEventPublisher},
 * khôi phục correlation ID qua ranh giới bất đồng bộ và bảo vệ thực thi đa pod bằng ShedLock.
 */
@Slf4j
@Component
public class OutboxRelayScheduler {

    private static final int BATCH_SIZE = 50;
    private static final int MAX_RETRIES = 5;
    private static final int MAX_ERROR_LENGTH = 500;
    private static final long PUBLISHED_RETENTION_DAYS = 7;
    private static final long DEAD_RETENTION_DAYS = 30;

    private final OutboxEventRepository outboxEventRepository;
    private final ObjectMapper objectMapper;
    private final ApplicationEventPublisher eventPublisher;
    private MeterRegistry meterRegistry;

    public OutboxRelayScheduler(
        OutboxEventRepository outboxEventRepository,
        ObjectMapper objectMapper,
        ApplicationEventPublisher eventPublisher
    ) {
        this.outboxEventRepository = outboxEventRepository;
        this.objectMapper = objectMapper;
        this.eventPublisher = eventPublisher;
    }

    @Autowired(required = false)
    void setMeterRegistry(ObjectProvider<MeterRegistry> provider) {
        this.meterRegistry = provider != null ? provider.getIfAvailable() : null;
    }

    @Scheduled(fixedDelayString = "5000")
    @SchedulerLock(name = "outboxRelay", lockAtMostFor = "PT5M", lockAtLeastFor = "PT2S")
    public void relayPendingEvents() {
        relayBatch();
    }

    @Scheduled(cron = "0 0 3 * * *")
    @SchedulerLock(name = "outboxRetention", lockAtMostFor = "PT10M", lockAtLeastFor = "PT30S")
    @Transactional
    public void cleanupOldEvents() {
        Instant now = Instant.now();
        long deletedPublished = outboxEventRepository.deleteByStatusAndCreatedDateBefore(
            OutboxStatus.PUBLISHED,
            now.minus(PUBLISHED_RETENTION_DAYS, ChronoUnit.DAYS)
        );
        long deletedDead = outboxEventRepository.deleteByStatusAndCreatedDateBefore(
            OutboxStatus.DEAD,
            now.minus(DEAD_RETENTION_DAYS, ChronoUnit.DAYS)
        );
        if (deletedPublished > 0 || deletedDead > 0) {
            log.info("Cleaned up outbox events: published={}, dead={}", deletedPublished, deletedDead);
        }
    }

    public void relayBatch() {
        List<OutboxEvent> pending = outboxEventRepository
            .findAllByStatusAndNextRetryAtLessThanEqualOrderByCreatedDateAsc(
                OutboxStatus.PENDING,
                Instant.now(),
                PageRequest.of(0, BATCH_SIZE)
            );
        for (OutboxEvent event : pending) {
            relaySingle(event);
        }
    }

    private void relaySingle(OutboxEvent event) {
        String previousCorrelationId = MDC.get(CorrelationIdFilter.MDC_KEY);
        if (event.getCorrelationId() != null && !event.getCorrelationId().trim().isEmpty()) {
            MDC.put(CorrelationIdFilter.MDC_KEY, event.getCorrelationId());
        }
        try {
            String eventType = event.getEventType();
            if (eventType == null || !eventType.startsWith("com.codemy.course.module.shared.event.")) {
                throw new IllegalArgumentException("Untrusted outbox event type: " + eventType);
            }
            Class<?> eventClass = Class.forName(eventType);
            Object domainEvent = objectMapper.readValue(event.getPayload(), eventClass);
            eventPublisher.publishEvent(domainEvent);
            event.setStatus(OutboxStatus.PUBLISHED);
            event.setPublishedAt(Instant.now());
            event.setLastError(null);
            outboxEventRepository.save(event);
            recordMetric("published");
        } catch (Exception ex) {
            int nextRetryCount = event.getRetryCount() + 1;
            event.setRetryCount(nextRetryCount);
            event.setLastError(truncateError(ex));
            if (nextRetryCount >= MAX_RETRIES) {
                event.setStatus(OutboxStatus.DEAD);
                recordMetric("dead");
                log.error(
                    "Outbox event id={} type={} reached max retries ({}) and marked DEAD",
                    event.getId(),
                    event.getEventType(),
                    MAX_RETRIES,
                    ex
                );
            } else {
                event.setNextRetryAt(Instant.now().plusSeconds(10L * nextRetryCount));
                recordMetric("retry");
                log.warn(
                    "Outbox event id={} type={} failed attempt {}; scheduled retry",
                    event.getId(),
                    event.getEventType(),
                    nextRetryCount,
                    ex
                );
            }
            outboxEventRepository.save(event);
        } finally {
            if (previousCorrelationId != null) {
                MDC.put(CorrelationIdFilter.MDC_KEY, previousCorrelationId);
            } else {
                MDC.remove(CorrelationIdFilter.MDC_KEY);
            }
        }
    }

    private void recordMetric(String result) {
        if (meterRegistry != null) {
            meterRegistry.counter("codemy_outbox_relay_total", "result", result).increment();
        }
    }

    private String truncateError(Exception ex) {
        String message = ex.getMessage();
        String raw = message != null ? ex.getClass().getSimpleName() + ": " + message : ex.getClass().getSimpleName();
        return raw.length() > MAX_ERROR_LENGTH ? raw.substring(0, MAX_ERROR_LENGTH) : raw;
    }
}
