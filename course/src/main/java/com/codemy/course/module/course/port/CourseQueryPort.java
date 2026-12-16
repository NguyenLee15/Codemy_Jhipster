package com.codemy.course.module.course.port;

import com.codemy.course.module.course.port.dto.CourseBasicInfo;
import com.codemy.course.module.course.port.dto.LessonResourceBasicInfo;
import com.codemy.course.module.course.port.dto.SectionBasicInfo;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Port chỉ đọc do module {@code course} cung cấp cho các module tiêu thụ (learning, order, review).
 */
public interface CourseQueryPort {
    Optional<CourseBasicInfo> findById(Long courseId);

    List<SectionBasicInfo> getCurriculum(Long courseId);

    List<LessonResourceBasicInfo> getLessonResources(Long lessonId);

    boolean existsLessonInCourse(Long courseId, Long lessonId);

    Optional<BigDecimal> findEffectivePrice(Long courseId);

    default Map<Long, CourseBasicInfo> findByIds(Collection<Long> courseIds) {
        return Collections.emptyMap();
    }

    default Map<Long, Integer> countPublishedLessonsByCourseIds(Collection<Long> courseIds) {
        return Collections.emptyMap();
    }
}
