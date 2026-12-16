package com.codemy.course.module.course.service.impl;

import com.codemy.course.module.course.domain.Course;
import com.codemy.course.module.course.domain.CoursePromotion;
import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.domain.enumeration.PromotionStatus;
import com.codemy.course.module.course.policy.CourseAccessPolicy;
import com.codemy.course.module.course.repository.CoursePromotionRepository;
import com.codemy.course.module.course.repository.CourseRepository;
import com.codemy.course.module.course.service.CoursePromotionService;
import com.codemy.course.module.course.service.dto.CoursePromotionDTO;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CoursePromotionServiceImpl implements CoursePromotionService {

    private static final String ENTITY_NAME = "coursePromotion";

    private final CourseRepository courseRepository;
    private final CoursePromotionRepository promotionRepository;
    private final CourseAccessPolicy courseAccessPolicy;
    private final UserDirectoryPort userDirectoryPort;

    /**
     * Tạo chiến dịch khuyến mãi mới cho khóa học (chỉ admin hoặc giảng viên sở hữu khóa học).
     */
    @Override
    @Transactional
    public CoursePromotionDTO create(Long courseId, CoursePromotionDTO dto) {
        if (dto.getStartAt() == null || (dto.getEndAt() != null && !dto.getEndAt().isAfter(dto.getStartAt()))) {
            throw new DomainAlertException("Thời gian kết thúc phải sau thời gian bắt đầu", ENTITY_NAME, "invaliddaterange");
        }
        Long actorId = CourseAccessSupport.resolveCurrentUserId(ENTITY_NAME, userDirectoryPort);

        Course course = courseRepository.findById(courseId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy khóa học", ENTITY_NAME, "coursenotfound"));

        CourseAccessSupport.assertCanModify(
            course,
            ENTITY_NAME,
            "Bạn không có quyền tạo khuyến mãi cho khóa học này",
            courseAccessPolicy,
            userDirectoryPort
        );

        CoursePromotion entity = new CoursePromotion();
        entity.setCourse(course);
        entity.setDiscountPercent(dto.getDiscountPercent());
        entity.setStartAt(dto.getStartAt());
        entity.setEndAt(dto.getEndAt());
        entity.setStatus(dto.getStatus() != null ? dto.getStatus() : PromotionStatus.ACTIVE);
        entity.setCreatorId(actorId);

        return toDto(promotionRepository.save(entity));
    }

    /**
     * Lấy danh sách khuyến mãi theo khóa học (public chỉ thấy khuyến mãi đang ACTIVE của khóa học PUBLISHED).
     */
    @Override
    @Transactional(readOnly = true)
    public Page<CoursePromotionDTO> findByCourse(Long courseId, Pageable pageable) {
        Course course = courseRepository.findById(courseId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy khóa học", ENTITY_NAME, "coursenotfound"));
        if (CourseAccessSupport.canManageCourse(course, courseAccessPolicy, userDirectoryPort)) {
            return promotionRepository.findAllByCourseId(courseId, pageable).map(this::toDto);
        }
        return promotionRepository
            .findPublicByCourseId(courseId, CourseStatus.PUBLISHED, PromotionStatus.ACTIVE, Instant.now(), pageable)
            .map(this::toDto);
    }

    /**
     * Lấy toàn bộ chiến dịch khuyến mãi phân trang (dành cho quản trị).
     */
    @Override
    @Transactional(readOnly = true)
    public Page<CoursePromotionDTO> findAll(Pageable pageable) {
        return promotionRepository.findAll(pageable).map(this::toDto);
    }

    /**
     * Lấy chi tiết chiến dịch khuyến mãi theo ID.
     */
    @Override
    @Transactional(readOnly = true)
    public Optional<CoursePromotionDTO> findOne(Long id) {
        return promotionRepository.findById(id).map(this::toDto);
    }

    /**
     * Cập nhật thông tin chiến dịch khuyến mãi.
     */
    @Override
    @Transactional
    public CoursePromotionDTO update(Long id, CoursePromotionDTO dto) {
        if (dto.getStartAt() == null || (dto.getEndAt() != null && !dto.getEndAt().isAfter(dto.getStartAt()))) {
            throw new DomainAlertException("Thời gian kết thúc phải sau thời gian bắt đầu", ENTITY_NAME, "invaliddaterange");
        }
        CoursePromotion entity = promotionRepository.findById(id)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy chiến dịch khuyến mãi", ENTITY_NAME, "promotionnotfound"));

        CourseAccessSupport.assertCanModify(
            entity.getCourse(),
            ENTITY_NAME,
            "Bạn không có quyền chỉnh sửa khuyến mãi cho khóa học này",
            courseAccessPolicy,
            userDirectoryPort
        );

        Course targetCourse = entity.getCourse();
        if (dto.getCourseId() != null && !dto.getCourseId().equals(targetCourse.getId())) {
            targetCourse = courseRepository.findById(dto.getCourseId())
                .orElseThrow(() -> new DomainAlertException("Không tìm thấy khóa học", ENTITY_NAME, "coursenotfound"));
            CourseAccessSupport.assertCanModify(
                targetCourse,
                ENTITY_NAME,
                "Bạn không có quyền tạo khuyến mãi cho khóa học này",
                courseAccessPolicy,
                userDirectoryPort
            );
        }

        entity.setCourse(targetCourse);
        entity.setDiscountPercent(dto.getDiscountPercent());
        entity.setStartAt(dto.getStartAt());
        entity.setEndAt(dto.getEndAt());
        if (dto.getStatus() != null) {
            entity.setStatus(dto.getStatus());
        }
        return toDto(promotionRepository.save(entity));
    }

    /**
     * Cập nhật trạng thái chiến dịch khuyến mãi (ACTIVE / INACTIVE / CANCELLED).
     */
    @Override
    @Transactional
    public CoursePromotionDTO updateStatus(Long id, PromotionStatus status) {
        CoursePromotion entity = promotionRepository.findById(id)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy chiến dịch khuyến mãi", ENTITY_NAME, "promotionnotfound"));
        entity.setStatus(status);
        return toDto(promotionRepository.save(entity));
    }

    /**
     * Xóa chiến dịch khuyến mãi theo ID.
     */
    @Override
    @Transactional
    public void delete(Long id) {
        CoursePromotion entity = promotionRepository.findById(id)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy chiến dịch khuyến mãi", ENTITY_NAME, "promotionnotfound"));
        promotionRepository.delete(entity);
    }

    private CoursePromotionDTO toDto(CoursePromotion entity) {
        CoursePromotionDTO dto = new CoursePromotionDTO();
        dto.setId(entity.getId());
        dto.setCourseId(entity.getCourse().getId());
        dto.setCourseTitle(entity.getCourse().getTitle());
        dto.setDiscountPercent(entity.getDiscountPercent());
        dto.setStartAt(entity.getStartAt());
        dto.setEndAt(entity.getEndAt());
        PromotionStatus effectiveStatus = entity.getStatus();
        if (effectiveStatus == PromotionStatus.ACTIVE && entity.getEndAt() != null && entity.getEndAt().isBefore(Instant.now())) {
            effectiveStatus = PromotionStatus.EXPIRED;
        }
        dto.setStatus(effectiveStatus);
        dto.setCreatedAt(entity.getCreatedDate());
        return dto;
    }
}
