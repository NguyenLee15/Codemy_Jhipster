package com.codemy.course.module.course.service.impl;

import com.codemy.course.module.course.domain.Category;
import com.codemy.course.module.course.domain.Course;
import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.mapper.CourseMapper;
import com.codemy.course.module.course.policy.CourseAccessPolicy;
import com.codemy.course.module.course.repository.CategoryRepository;
import com.codemy.course.module.course.repository.CourseRepository;
import com.codemy.course.module.course.service.CourseService;
import com.codemy.course.module.course.service.dto.CourseDTO;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CourseServiceImpl implements CourseService {

    private static final String ENTITY_NAME = "course";

    private final CourseRepository courseRepository;
    private final CategoryRepository categoryRepository;
    private final CourseMapper courseMapper;
    private final com.codemy.course.module.learning.port.EnrollmentQueryPort enrollmentQueryPort;
    private final com.codemy.course.module.course.repository.CoursePromotionRepository coursePromotionRepository;
    private final CourseAccessPolicy courseAccessPolicy;
    private final UserDirectoryPort userDirectoryPort;

    /**
     * Tạo mới hoặc cập nhật thông tin khóa học (kiểm tra danh mục và tính duy nhất của slug).
     */
    @Override
    @Transactional
    public CourseDTO save(CourseDTO dto) {
        Category category = categoryRepository.findById(dto.getCategoryId())
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy danh mục khóa học", ENTITY_NAME, "categorynotfound"));
        if (dto.getId() == null) {
            if (courseRepository.existsBySlug(dto.getSlug())) {
                throw new DomainAlertException("Đường dẫn (slug) khóa học đã tồn tại", ENTITY_NAME, "slugexists");
            }
            Course entity = courseMapper.toEntity(dto);
            entity.setCategory(category);
            if (entity.getStatus() == null) {
                entity.setStatus(CourseStatus.DRAFT);
            }
            return courseMapper.toDto(courseRepository.save(entity));
        }

        if (courseRepository.existsBySlugAndIdNot(dto.getSlug(), dto.getId())) {
            throw new DomainAlertException("Đường dẫn (slug) khóa học đã tồn tại", ENTITY_NAME, "slugexists");
        }
        Course existing = courseRepository.findById(dto.getId())
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy khóa học", ENTITY_NAME, "notfound"));
        existing.setCategory(category);
        existing.setTitle(dto.getTitle());
        existing.setSlug(dto.getSlug());
        existing.setSubtitle(dto.getSubtitle());
        existing.setDescription(dto.getDescription());
        existing.setPrice(dto.getPrice());
        existing.setLevel(dto.getLevel());
        existing.setThumbnailUrl(dto.getThumbnailUrl());
        if (dto.getStatus() != null) {
            existing.setStatus(dto.getStatus());
        }
        if (dto.getInstructorId() != null) {
            existing.setInstructorId(dto.getInstructorId());
        }
        return courseMapper.toDto(courseRepository.save(existing));
    }

    /**
     * Lấy danh sách khóa học đã xuất bản theo trang.
     */
    @Override
    @Transactional(readOnly = true)
    public Page<CourseDTO> findPublished(Pageable pageable) {
        return courseRepository.findAllByStatus(CourseStatus.PUBLISHED, pageable).map(this::enrichDto);
    }

    /**
     * Lấy chi tiết khóa học theo ID (chỉ admin/giảng viên sở hữu mới xem được khóa học chưa xuất bản).
     */
    @Override
    @Transactional(readOnly = true)
    public Optional<CourseDTO> findOne(Long id) {
        return courseRepository.findOneWithCategoryById(id).map(course -> {
            if (course.getStatus() != CourseStatus.PUBLISHED
                && !CourseAccessSupport.canManageCourse(course, courseAccessPolicy, userDirectoryPort)) {
                throw new DomainAlertException("Bạn không có quyền xem khóa học chưa xuất bản", ENTITY_NAME, "forbidden");
            }
            return enrichDto(course);
        });
    }

    private CourseDTO enrichDto(Course course) {
        CourseDTO dto = courseMapper.toDto(course);
        dto.setStudentCount(enrollmentQueryPort.countEnrolledStudents(course.getId()));
        java.util.List<com.codemy.course.module.course.domain.CoursePromotion> promos =
            coursePromotionRepository.findActivePromotions(
                course.getId(),
                com.codemy.course.module.course.domain.enumeration.PromotionStatus.ACTIVE,
                java.time.Instant.now()
            );
        if (!promos.isEmpty() && course.getPrice() != null && course.getPrice().compareTo(java.math.BigDecimal.ZERO) > 0) {
            java.math.BigDecimal percentBd = promos.get(0).getDiscountPercent();
            Integer percent = percentBd != null ? percentBd.intValue() : null;
            if (percent != null && percent > 0 && percent <= 100) {
                java.math.BigDecimal factor = java.math.BigDecimal.valueOf(100 - percent)
                    .divide(java.math.BigDecimal.valueOf(100), 4, java.math.RoundingMode.HALF_UP);
                dto.setSalePrice(course.getPrice().multiply(factor).setScale(2, java.math.RoundingMode.HALF_UP));
                dto.setDiscountPercent(percent);
            }
        }
        return dto;
    }
}
