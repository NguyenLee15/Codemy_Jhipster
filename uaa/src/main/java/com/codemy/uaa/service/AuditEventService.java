package com.codemy.uaa.service;

import io.github.jhipster.config.JHipsterProperties;
import com.codemy.uaa.config.audit.AuditEventConverter;
import com.codemy.uaa.repository.PersistenceAuditEventRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.springframework.boot.actuate.audit.AuditEvent;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

/**
 * Service quản lý các sự kiện audit.
 * <p>
 * Đây là triển khai mặc định hỗ trợ {@code AuditEventRepository} của Spring Boot Actuator.
 */
@Slf4j
@RequiredArgsConstructor
@Service
@Transactional
public class AuditEventService {

    private final JHipsterProperties jHipsterProperties;

    private final PersistenceAuditEventRepository persistenceAuditEventRepository;

    private final AuditEventConverter auditEventConverter;

    /**
     * Các sự kiện audit cũ sẽ tự động bị xóa sau 30 ngày.
     * Tác vụ được lên lịch chạy vào 12:00 (trưa).
     */
    @Scheduled(cron = "0 0 12 * * ?")
    @SchedulerLock(name = "removeOldAuditEvents", lockAtMostFor = "PT10M", lockAtLeastFor = "PT30S")
    public void removeOldAuditEvents() {
        persistenceAuditEventRepository
            .findByAuditEventDateBefore(Instant.now().minus(jHipsterProperties.getAuditEvents().getRetentionPeriod(), ChronoUnit.DAYS))
            .forEach(auditEvent -> {
                log.debug("Deleting audit data {}", auditEvent);
                persistenceAuditEventRepository.delete(auditEvent);
            });
    }

    @Transactional(readOnly = true)
    public Page<AuditEvent> findAll(Pageable pageable) {
        return persistenceAuditEventRepository.findAll(pageable)
            .map(auditEventConverter::convertToAuditEvent);
    }

    @Transactional(readOnly = true)
    public Page<AuditEvent> findByDates(Instant fromDate, Instant toDate, Pageable pageable) {
        return persistenceAuditEventRepository.findAllByAuditEventDateBetween(fromDate, toDate, pageable)
            .map(auditEventConverter::convertToAuditEvent);
    }

    @Transactional(readOnly = true)
    public Optional<AuditEvent> find(Long id) {
        return persistenceAuditEventRepository.findById(id)
            .map(auditEventConverter::convertToAuditEvent);
    }
}
