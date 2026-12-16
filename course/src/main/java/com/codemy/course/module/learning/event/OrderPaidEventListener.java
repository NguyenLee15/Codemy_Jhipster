package com.codemy.course.module.learning.event;

import com.codemy.course.module.learning.domain.Enrollment;
import com.codemy.course.module.learning.domain.enumeration.EnrollmentSource;
import com.codemy.course.module.learning.domain.enumeration.EnrollmentStatus;
import com.codemy.course.module.learning.repository.EnrollmentRepository;
import com.codemy.course.module.shared.event.OrderPaidEvent;
import io.micrometer.core.instrument.MeterRegistry;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.Objects;
import java.util.Optional;

/**
 * Ghi danh idempotent cho người mua vào tất cả khóa học đã thanh toán sau khi {@link OrderPaidEvent} commit.
 */
@Slf4j
@Component
public class OrderPaidEventListener {

    private final EnrollmentRepository enrollmentRepository;
    private MeterRegistry meterRegistry;
    private TransactionTemplate transactionTemplate;

    public OrderPaidEventListener(EnrollmentRepository enrollmentRepository) {
        this.enrollmentRepository = enrollmentRepository;
    }

    @Autowired(required = false)
    void setMeterRegistry(ObjectProvider<MeterRegistry> provider) {
        this.meterRegistry = provider != null ? provider.getIfAvailable() : null;
    }

    @Autowired(required = false)
    void setTransactionTemplate(ObjectProvider<TransactionTemplate> provider) {
        this.transactionTemplate = provider != null ? provider.getIfAvailable() : null;
    }

    @EventListener
    public void onOrderPaid(OrderPaidEvent event) {
        if (event == null || event.getCourseIds() == null || event.getUserId() == null) {
            return;
        }
        event.getCourseIds().stream()
            .filter(Objects::nonNull)
            .distinct()
            .forEach(courseId -> enrollCourse(event, courseId));
        log.debug("Processed OrderPaidEvent for orderCode={}", event.getOrderCode());
    }

    private void enrollCourse(OrderPaidEvent event, Long courseId) {
        try {
            runInNewTx(() -> upsertPaidEnrollment(event, courseId));
        } catch (DataIntegrityViolationException ex) {
            log.debug("Concurrent enrollment already created for userId={} courseId={}", event.getUserId(), courseId);
        }
    }

    private void upsertPaidEnrollment(OrderPaidEvent event, Long courseId) {
        Optional<Enrollment> existingOpt = enrollmentRepository.findOneByUserIdAndCourseId(event.getUserId(), courseId);
        if (existingOpt.isPresent()) {
            Enrollment existing = existingOpt.get();
            if (existing.getStatus() == EnrollmentStatus.CANCELLED) {
                existing.setStatus(EnrollmentStatus.ACTIVE);
                existing.setRevokedAt(null);
                existing.setOrderId(event.getOrderId());
                existing.setSource(EnrollmentSource.PURCHASE);
                existing.setEnrolledAt(Instant.now());
                enrollmentRepository.save(existing);
            }
            return;
        }
        Enrollment enrollment = new Enrollment();
        enrollment.setUserId(event.getUserId());
        enrollment.setCourseId(courseId);
        enrollment.setOrderId(event.getOrderId());
        enrollment.setSource(EnrollmentSource.PURCHASE);
        enrollment.setStatus(EnrollmentStatus.ACTIVE);
        enrollment.setEnrolledAt(Instant.now());
        enrollmentRepository.saveAndFlush(enrollment);
        if (meterRegistry != null) {
            meterRegistry.counter("codemy_enrollment_total", "source", "purchase").increment();
        }
    }

    private void runInNewTx(Runnable action) {
        if (transactionTemplate != null && transactionTemplate.getTransactionManager() != null) {
            TransactionTemplate requiresNew = new TransactionTemplate(transactionTemplate.getTransactionManager());
            requiresNew.setPropagationBehavior(org.springframework.transaction.TransactionDefinition.PROPAGATION_REQUIRES_NEW);
            requiresNew.executeWithoutResult(status -> action.run());
        } else {
            action.run();
        }
    }
}
