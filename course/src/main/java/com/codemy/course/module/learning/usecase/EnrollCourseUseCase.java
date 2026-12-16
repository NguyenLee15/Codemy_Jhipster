package com.codemy.course.module.learning.usecase;

import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.port.CourseQueryPort;
import com.codemy.course.module.course.port.dto.CourseBasicInfo;
import com.codemy.course.module.learning.domain.Enrollment;
import com.codemy.course.module.learning.domain.LessonProgress;
import com.codemy.course.module.learning.domain.enumeration.EnrollmentSource;
import com.codemy.course.module.learning.domain.enumeration.EnrollmentStatus;
import com.codemy.course.module.learning.repository.EnrollmentRepository;
import com.codemy.course.module.learning.repository.LessonProgressRepository;
import com.codemy.course.module.learning.service.dto.EnrollmentDTO;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import com.codemy.course.security.SecurityUtils;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Xử lý ghi danh khóa học idempotent: xác thực người dùng qua {@link UserDirectoryPort}
 * và trạng thái/học phí khóa học qua {@link CourseQueryPort}.
 */
@Component
public class EnrollCourseUseCase {

    private static final String ENTITY_NAME = "enrollment";

    private final EnrollmentRepository enrollmentRepository;
    private final CourseQueryPort courseQueryPort;
    private final UserDirectoryPort userDirectoryPort;
    private LessonProgressRepository lessonProgressRepository;
    private MeterRegistry meterRegistry;
    private TransactionTemplate transactionTemplate;

    public EnrollCourseUseCase(
        EnrollmentRepository enrollmentRepository,
        CourseQueryPort courseQueryPort,
        UserDirectoryPort userDirectoryPort
    ) {
        this.enrollmentRepository = enrollmentRepository;
        this.courseQueryPort = courseQueryPort;
        this.userDirectoryPort = userDirectoryPort;
    }

    @Autowired(required = false)
    void setLessonProgressRepository(LessonProgressRepository lessonProgressRepository) {
        this.lessonProgressRepository = lessonProgressRepository;
    }

    @Autowired(required = false)
    void setMeterRegistry(ObjectProvider<MeterRegistry> provider) {
        this.meterRegistry = provider != null ? provider.getIfAvailable() : null;
    }

    @Autowired(required = false)
    void setTransactionTemplate(ObjectProvider<TransactionTemplate> provider) {
        this.transactionTemplate = provider != null ? provider.getIfAvailable() : null;
    }

    public EnrollmentDTO enrollCurrentUser(Long courseId) {
        UserBasicInfo user = resolveCurrentUser();

        CourseBasicInfo course = courseQueryPort.findById(courseId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy khóa học", ENTITY_NAME, "coursenotfound"));

        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw new DomainAlertException("Khóa học chưa được xuất bản", ENTITY_NAME, "coursenotpublished");
        }
        BigDecimal effectivePrice = courseQueryPort.findEffectivePrice(courseId)
            .orElse(course.getPrice() != null ? course.getPrice() : BigDecimal.ZERO);
        if (effectivePrice.compareTo(BigDecimal.ZERO) > 0) {
            throw new DomainAlertException("Khóa học có phí cần hoàn tất đơn hàng trước khi học", ENTITY_NAME, "paymentrequired");
        }

        try {
            return runInTx(() -> upsertFreeEnrollment(user.getId(), courseId));
        } catch (DataIntegrityViolationException ex) {
            return runInTx(() -> enrollmentRepository.findOneByUserIdAndCourseId(user.getId(), courseId)
                .map(this::toDto)
                .orElseThrow(() -> ex));
        }
    }

    private EnrollmentDTO upsertFreeEnrollment(Long userId, Long courseId) {
        Optional<Enrollment> existingOpt = enrollmentRepository.findOneByUserIdAndCourseId(userId, courseId);
        if (existingOpt.isPresent()) {
            Enrollment existing = existingOpt.get();
            if (existing.getStatus() == EnrollmentStatus.CANCELLED) {
                existing.setStatus(EnrollmentStatus.ACTIVE);
                existing.setRevokedAt(null);
                existing.setEnrolledAt(Instant.now());
                return toDto(enrollmentRepository.save(existing));
            }
            return toDto(existing);
        }

        Enrollment enrollment = new Enrollment();
        enrollment.setUserId(userId);
        enrollment.setCourseId(courseId);
        enrollment.setSource(EnrollmentSource.FREE);
        enrollment.setStatus(EnrollmentStatus.ACTIVE);
        enrollment.setEnrolledAt(Instant.now());
        Enrollment saved = enrollmentRepository.saveAndFlush(enrollment);
        if (meterRegistry != null) {
            meterRegistry.counter("codemy_enrollment_total", "source", "free").increment();
        }
        return toDto(saved);
    }

    private <T> T runInTx(java.util.function.Supplier<T> action) {
        return transactionTemplate != null ? transactionTemplate.execute(status -> action.get()) : action.get();
    }

    @Transactional(readOnly = true)
    public Page<EnrollmentDTO> findMyEnrollments(Pageable pageable) {
        UserBasicInfo user = resolveCurrentUser();
        Page<Enrollment> page = enrollmentRepository.findAllByUserIdAndStatusOrderByEnrolledAtDesc(
            user.getId(),
            EnrollmentStatus.ACTIVE,
            pageable
        );
        List<Long> courseIds = page.getContent().stream()
            .map(Enrollment::getCourseId)
            .distinct()
            .collect(Collectors.toList());
        if (courseIds.isEmpty()) {
            return page.map(this::toDto);
        }

        Map<Long, CourseBasicInfo> coursesById = courseQueryPort.findByIds(courseIds);
        Map<Long, Integer> totalLessonsByCourse = courseQueryPort.countPublishedLessonsByCourseIds(courseIds);
        Map<Long, List<LessonProgress>> progressByCourse = lessonProgressRepository != null
            ? lessonProgressRepository.findAllByUserIdAndCourseIdIn(user.getId(), courseIds).stream()
                .collect(Collectors.groupingBy(LessonProgress::getCourseId))
            : Collections.emptyMap();

        return page.map(enrollment -> {
            CourseBasicInfo course = coursesById.get(enrollment.getCourseId());
            int totalLessons = totalLessonsByCourse.getOrDefault(enrollment.getCourseId(), 0);
            long completedLessons = progressByCourse.getOrDefault(enrollment.getCourseId(), Collections.emptyList())
                .stream()
                .filter(p -> Boolean.TRUE.equals(p.getCompleted()))
                .count();
            int progressPercent = totalLessons > 0 ? (int) Math.round((completedLessons * 100.0) / totalLessons) : 0;
            return new EnrollmentDTO(
                enrollment.getId(),
                enrollment.getUserId(),
                enrollment.getCourseId(),
                enrollment.getStatus(),
                enrollment.getEnrolledAt(),
                course != null ? course.getTitle() : null,
                course != null ? course.getSlug() : null,
                course != null ? course.getThumbnailUrl() : null,
                progressPercent
            );
        });
    }

    @Transactional(readOnly = true)
    public Page<EnrollmentDTO> findAllEnrollments(Pageable pageable) {
        Page<Enrollment> page = enrollmentRepository.findAll(pageable);
        List<Long> courseIds = page.getContent().stream()
            .map(Enrollment::getCourseId)
            .distinct()
            .collect(Collectors.toList());
        Map<Long, CourseBasicInfo> coursesById = courseIds.isEmpty()
            ? Collections.emptyMap()
            : courseQueryPort.findByIds(courseIds);
        return page.map(enrollment -> {
            CourseBasicInfo course = coursesById.get(enrollment.getCourseId());
            return new EnrollmentDTO(
                enrollment.getId(),
                enrollment.getUserId(),
                enrollment.getCourseId(),
                enrollment.getStatus(),
                enrollment.getEnrolledAt(),
                course != null ? course.getTitle() : null,
                course != null ? course.getSlug() : null,
                course != null ? course.getThumbnailUrl() : null,
                null
            );
        });
    }

    @Transactional
    public EnrollmentDTO enrollUserByAdmin(Long userId, Long courseId) {
        courseQueryPort.findById(courseId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy khóa học", ENTITY_NAME, "coursenotfound"));

        Optional<Enrollment> existingOpt = enrollmentRepository.findOneByUserIdAndCourseId(userId, courseId);
        if (existingOpt.isPresent()) {
            Enrollment existing = existingOpt.get();
            existing.setStatus(EnrollmentStatus.ACTIVE);
            existing.setRevokedAt(null);
            existing.setSource(EnrollmentSource.ADMIN);
            if (existing.getEnrolledAt() == null) {
                existing.setEnrolledAt(Instant.now());
            }
            return toDto(enrollmentRepository.save(existing));
        }
        Enrollment enrollment = new Enrollment();
        enrollment.setUserId(userId);
        enrollment.setCourseId(courseId);
        enrollment.setSource(EnrollmentSource.ADMIN);
        enrollment.setStatus(EnrollmentStatus.ACTIVE);
        enrollment.setEnrolledAt(Instant.now());
        return toDto(enrollmentRepository.save(enrollment));
    }

    @Transactional
    public EnrollmentDTO revokeEnrollment(Long enrollmentId) {
        Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy lượt ghi danh", ENTITY_NAME, "notfound"));
        enrollment.setStatus(EnrollmentStatus.CANCELLED);
        enrollment.setRevokedAt(Instant.now());
        return toDto(enrollmentRepository.save(enrollment));
    }

    private UserBasicInfo resolveCurrentUser() {
        String login = SecurityUtils.getCurrentUserLogin()
            .orElseThrow(() -> new DomainAlertException("Vui lòng đăng nhập để tiếp tục", ENTITY_NAME, "unauthenticated"));
        return userDirectoryPort.findByLogin(login)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy thông tin người dùng", ENTITY_NAME, "usernotfound"));
    }

    private EnrollmentDTO toDto(Enrollment entity) {
        return new EnrollmentDTO(
            entity.getId(),
            entity.getUserId(),
            entity.getCourseId(),
            entity.getStatus(),
            entity.getEnrolledAt()
        );
    }
}
