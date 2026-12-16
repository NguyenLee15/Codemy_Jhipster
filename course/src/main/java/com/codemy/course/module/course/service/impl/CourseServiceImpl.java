package com.codemy.course.module.course.service.impl;

import com.codemy.course.module.course.domain.Category;
import com.codemy.course.module.course.domain.Course;
import com.codemy.course.module.course.domain.CoursePromotion;
import com.codemy.course.module.course.domain.enumeration.CourseLevel;
import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.domain.enumeration.PromotionStatus;
import com.codemy.course.module.course.mapper.CourseMapper;
import com.codemy.course.module.course.policy.CourseAccessPolicy;
import com.codemy.course.module.course.repository.CategoryRepository;
import com.codemy.course.module.course.repository.CoursePromotionRepository;
import com.codemy.course.module.course.repository.CourseRepository;
import com.codemy.course.module.course.service.CourseService;
import com.codemy.course.module.course.service.dto.CourseDTO;
import com.codemy.course.module.learning.port.EnrollmentQueryPort;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.ConcurrencyFailureException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CourseServiceImpl implements CourseService {

    private static final String ENTITY_NAME = "course";

    private final CourseRepository courseRepository;
    private final CategoryRepository categoryRepository;
    private final CourseMapper courseMapper;
    private final EnrollmentQueryPort enrollmentQueryPort;
    private final CoursePromotionRepository coursePromotionRepository;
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
        if (dto.getVersion() != null && !dto.getVersion().equals(existing.getVersion())) {
            throw new ConcurrencyFailureException("Khóa học vừa được cập nhật bởi người khác");
        }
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
        return enrichPage(courseRepository.findAllByStatus(CourseStatus.PUBLISHED, pageable));
    }

    /**
     * Tìm kiếm và lọc khóa học đã xuất bản theo trang.
     */
    @Override
    @Transactional(readOnly = true)
    public Page<CourseDTO> findPublished(
        String keyword,
        Long categoryId,
        String categorySlug,
        CourseLevel level,
        Boolean free,
        Pageable pageable
    ) {
        String normalizedKeyword = keyword != null && !keyword.trim().isEmpty() ? keyword.trim() : null;
        String normalizedSlug = categorySlug != null && !categorySlug.trim().isEmpty() ? categorySlug.trim() : null;
        if (normalizedKeyword == null && categoryId == null && normalizedSlug == null && level == null && free == null) {
            return findPublished(pageable);
        }
        return enrichPage(
            courseRepository.searchPublished(
                CourseStatus.PUBLISHED,
                normalizedKeyword,
                categoryId,
                normalizedSlug,
                level,
                free,
                pageable
            )
        );
    }

    /**
     * Lấy danh sách tất cả khóa học (kể cả DRAFT/ARCHIVED) cho trang quản trị.
     */
    @Override
    @Transactional(readOnly = true)
    public Page<CourseDTO> findAll(Pageable pageable) {
        return enrichPage(courseRepository.findAll(pageable));
    }

    /**
     * Xóa mềm khóa học theo ID.
     */
    @Override
    @Transactional
    public void delete(Long id) {
        Course existing = courseRepository.findById(id)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy khóa học", ENTITY_NAME, "notfound"));
        existing.setDeletedAt(Instant.now());
        existing.setSlug(existing.getSlug() + "-deleted-" + id);
        courseRepository.save(existing);
    }

    private Page<CourseDTO> enrichPage(Page<Course> page) {
        List<Long> courseIds = page.getContent().stream().map(Course::getId).collect(Collectors.toList());
        if (courseIds.isEmpty()) {
            return page.map(courseMapper::toDto);
        }
        Map<Long, Long> studentCounts = enrollmentQueryPort.countEnrolledStudentsByCourseIds(courseIds);
        Map<Long, List<CoursePromotion>> promosByCourse = coursePromotionRepository
            .findActivePromotionsByCourseIds(courseIds, PromotionStatus.ACTIVE, Instant.now())
            .stream()
            .collect(Collectors.groupingBy(p -> p.getCourse().getId()));
        return page.map(course -> enrichDto(
            course,
            studentCounts.getOrDefault(course.getId(), 0L),
            promosByCourse.getOrDefault(course.getId(), Collections.emptyList())
        ));
    }

    /**
     * Lấy chi tiết khóa học theo ID (chỉ admin/giảng viên sở hữu mới xem được khóa học chưa xuất bản).
     */
    @Override
    @Transactional(readOnly = true)
    public Optional<CourseDTO> findOne(Long id) {
        return courseRepository.findOneWithCategoryById(id).map(this::toVisibleDto);
    }

    /**
     * Lấy chi tiết khóa học theo slug (chỉ admin/giảng viên sở hữu mới xem được khóa học chưa xuất bản).
     */
    @Override
    @Transactional(readOnly = true)
    public Optional<CourseDTO> findOneBySlug(String slug) {
        return courseRepository.findOneWithCategoryBySlug(slug).map(this::toVisibleDto);
    }

    private CourseDTO toVisibleDto(Course course) {
        if (course.getStatus() != CourseStatus.PUBLISHED
            && !CourseAccessSupport.canManageCourse(course, courseAccessPolicy, userDirectoryPort)) {
            throw new DomainAlertException("Bạn không có quyền xem khóa học chưa xuất bản", ENTITY_NAME, "forbidden");
        }
        long studentCount = enrollmentQueryPort.countEnrolledStudents(course.getId());
        List<CoursePromotion> promos = coursePromotionRepository.findActivePromotions(
            course.getId(),
            PromotionStatus.ACTIVE,
            Instant.now()
        );
        return enrichDto(course, studentCount, promos);
    }

    private CourseDTO enrichDto(Course course, long studentCount, List<CoursePromotion> promos) {
        CourseDTO dto = courseMapper.toDto(course);
        dto.setStudentCount(studentCount);
        if (!promos.isEmpty() && course.getPrice() != null && course.getPrice().compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal percentBd = promos.get(0).getDiscountPercent();
            if (percentBd != null && percentBd.compareTo(BigDecimal.ZERO) > 0 && percentBd.compareTo(BigDecimal.valueOf(100)) <= 0) {
                BigDecimal multiplier = BigDecimal.ONE.subtract(
                    percentBd.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP)
                );
                dto.setSalePrice(course.getPrice().multiply(multiplier).setScale(2, RoundingMode.HALF_UP).max(BigDecimal.ZERO));
                dto.setDiscountPercent(percentBd.intValue());
            }
        }
        return dto;
    }
}
