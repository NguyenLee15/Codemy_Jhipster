package com.codemy.course.module.course.adapter;

import com.codemy.course.module.course.domain.Course;
import com.codemy.course.module.course.domain.CoursePromotion;
import com.codemy.course.module.course.domain.Lesson;
import com.codemy.course.module.course.domain.LessonResource;
import com.codemy.course.module.course.domain.Section;
import com.codemy.course.module.course.domain.enumeration.LessonStatus;
import com.codemy.course.module.course.domain.enumeration.PromotionStatus;
import com.codemy.course.module.course.port.CourseQueryPort;
import com.codemy.course.module.course.port.dto.CourseBasicInfo;
import com.codemy.course.module.course.port.dto.LessonBasicInfo;
import com.codemy.course.module.course.port.dto.LessonResourceBasicInfo;
import com.codemy.course.module.course.port.dto.SectionBasicInfo;
import com.codemy.course.module.course.repository.CoursePromotionRepository;
import com.codemy.course.module.course.repository.CourseRepository;
import com.codemy.course.module.course.repository.LessonRepository;
import com.codemy.course.module.course.repository.LessonResourceRepository;
import com.codemy.course.module.course.repository.SectionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Collection;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class CourseQueryPortAdapter implements CourseQueryPort {

    private final CourseRepository courseRepository;
    private final SectionRepository sectionRepository;
    private final LessonRepository lessonRepository;
    private final LessonResourceRepository lessonResourceRepository;
    private final CoursePromotionRepository coursePromotionRepository;

    @Override
    @Transactional(readOnly = true)
    public Optional<CourseBasicInfo> findById(Long courseId) {
        if (courseId == null) {
            return Optional.empty();
        }
        return courseRepository.findById(courseId).map(this::toBasicInfo);
    }

    @Override
    @Transactional(readOnly = true)
    public Map<Long, CourseBasicInfo> findByIds(Collection<Long> courseIds) {
        if (courseIds == null || courseIds.isEmpty()) {
            return Collections.emptyMap();
        }
        return courseRepository.findAllById(courseIds).stream()
            .map(this::toBasicInfo)
            .collect(Collectors.toMap(CourseBasicInfo::getId, Function.identity(), (a, b) -> a));
    }

    @Override
    @Transactional(readOnly = true)
    public Map<Long, Integer> countPublishedLessonsByCourseIds(Collection<Long> courseIds) {
        if (courseIds == null || courseIds.isEmpty()) {
            return Collections.emptyMap();
        }
        Map<Long, Integer> counts = new HashMap<>();
        for (Object[] row : lessonRepository.countByCourseIdsAndStatus(courseIds, LessonStatus.PUBLISHED)) {
            if (row != null && row.length >= 2 && row[0] instanceof Number && row[1] instanceof Number) {
                counts.put(((Number) row[0]).longValue(), ((Number) row[1]).intValue());
            }
        }
        return counts;
    }

    @Override
    @Transactional(readOnly = true)
    public List<SectionBasicInfo> getCurriculum(Long courseId) {
        if (courseId == null) {
            return Collections.emptyList();
        }
        List<Section> sections = sectionRepository.findAllByCourseIdOrderByOrderIndexAsc(courseId);
        if (sections.isEmpty()) {
            return Collections.emptyList();
        }
        Map<Long, List<LessonBasicInfo>> lessonsBySection = lessonRepository
            .findAllBySectionCourseIdAndStatusOrderBySectionOrderIndexAscOrderIndexAsc(courseId, LessonStatus.PUBLISHED)
            .stream()
            .collect(Collectors.groupingBy(
                lesson -> lesson.getSection().getId(),
                Collectors.mapping(this::toLessonBasicInfo, Collectors.toList())
            ));

        return sections.stream()
            .map(s -> new SectionBasicInfo(
                s.getId(),
                s.getTitle(),
                s.getOrderIndex(),
                lessonsBySection.getOrDefault(s.getId(), Collections.emptyList())
            ))
            .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<LessonResourceBasicInfo> getLessonResources(Long lessonId) {
        if (lessonId == null) {
            return Collections.emptyList();
        }
        return lessonResourceRepository.findAllByLessonId(lessonId).stream()
            .map(this::toLessonResourceBasicInfo)
            .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public boolean existsLessonInCourse(Long courseId, Long lessonId) {
        if (courseId == null || lessonId == null) {
            return false;
        }
        return lessonRepository.existsByIdAndSectionCourseIdAndStatus(lessonId, courseId, LessonStatus.PUBLISHED);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<BigDecimal> findEffectivePrice(Long courseId) {
        if (courseId == null) {
            return Optional.empty();
        }
        return courseRepository.findById(courseId).map(course -> {
            BigDecimal basePrice = course.getPrice() != null ? course.getPrice() : BigDecimal.ZERO;
            if (basePrice.compareTo(BigDecimal.ZERO) <= 0) {
                return BigDecimal.ZERO;
            }
            List<CoursePromotion> active = coursePromotionRepository.findActivePromotions(
                courseId,
                PromotionStatus.ACTIVE,
                Instant.now()
            );
            if (active.isEmpty()) {
                return basePrice;
            }
            BigDecimal discountPercent = active.get(0).getDiscountPercent();
            BigDecimal multiplier = BigDecimal.ONE.subtract(
                discountPercent.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP)
            );
            return basePrice.multiply(multiplier).setScale(2, RoundingMode.HALF_UP).max(BigDecimal.ZERO);
        });
    }

    private CourseBasicInfo toBasicInfo(Course course) {
        return new CourseBasicInfo(
            course.getId(),
            course.getInstructorId(),
            course.getTitle(),
            course.getSlug(),
            course.getPrice(),
            course.getStatus(),
            course.getThumbnailUrl()
        );
    }

    private LessonBasicInfo toLessonBasicInfo(Lesson lesson) {
        return new LessonBasicInfo(
            lesson.getId(),
            lesson.getSection().getId(),
            lesson.getTitle(),
            lesson.getVideoUrl(),
            lesson.getDurationSeconds(),
            lesson.getOrderIndex(),
            lesson.getFreePreview(),
            lesson.getStatus()
        );
    }

    private LessonResourceBasicInfo toLessonResourceBasicInfo(LessonResource resource) {
        return new LessonResourceBasicInfo(
            resource.getId(),
            resource.getLesson().getId(),
            resource.getTitle(),
            resource.getResourceUrl(),
            resource.getResourceType(),
            resource.getCreatedAt()
        );
    }
}
