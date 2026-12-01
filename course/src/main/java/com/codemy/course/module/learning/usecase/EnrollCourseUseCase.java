package com.codemy.course.module.learning.usecase;

import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.port.CourseQueryPort;
import com.codemy.course.module.course.port.dto.CourseBasicInfo;
import com.codemy.course.module.learning.domain.Enrollment;
import com.codemy.course.module.learning.domain.enumeration.EnrollmentSource;
import com.codemy.course.module.learning.domain.enumeration.EnrollmentStatus;
import com.codemy.course.module.learning.repository.EnrollmentRepository;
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

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;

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
    private MeterRegistry meterRegistry;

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
    void setMeterRegistry(ObjectProvider<MeterRegistry> provider) {
        this.meterRegistry = provider != null ? provider.getIfAvailable() : null;
    }

    @Transactional
    public EnrollmentDTO enrollCurrentUser(Long courseId) {
        UserBasicInfo user = resolveCurrentUser();

        CourseBasicInfo course = courseQueryPort.findById(courseId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy khóa học", ENTITY_NAME, "coursenotfound"));

        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw new DomainAlertException("Khóa học chưa được xuất bản", ENTITY_NAME, "coursenotpublished");
        }
        if (course.getPrice() != null && course.getPrice().compareTo(BigDecimal.ZERO) > 0) {
            throw new DomainAlertException("Khóa học có phí cần hoàn tất đơn hàng trước khi học", ENTITY_NAME, "paymentrequired");
        }

        Optional<Enrollment> existingOpt = enrollmentRepository.findOneByUserIdAndCourseId(user.getId(), courseId);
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
        enrollment.setUserId(user.getId());
        enrollment.setCourseId(courseId);
        enrollment.setSource(EnrollmentSource.FREE);
        enrollment.setStatus(EnrollmentStatus.ACTIVE);
        enrollment.setEnrolledAt(Instant.now());
        try {
            Enrollment saved = enrollmentRepository.saveAndFlush(enrollment);
            if (meterRegistry != null) {
                meterRegistry.counter("codemy_enrollment_total", "source", "free").increment();
            }
            return toDto(saved);
        } catch (DataIntegrityViolationException ex) {
            return enrollmentRepository.findOneByUserIdAndCourseId(user.getId(), courseId)
                .map(this::toDto)
                .orElseThrow(() -> ex);
        }
    }

    @Transactional(readOnly = true)
    public Page<EnrollmentDTO> findMyEnrollments(Pageable pageable) {
        UserBasicInfo user = resolveCurrentUser();
        return enrollmentRepository.findAllByUserId(user.getId(), pageable).map(this::toDto);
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
