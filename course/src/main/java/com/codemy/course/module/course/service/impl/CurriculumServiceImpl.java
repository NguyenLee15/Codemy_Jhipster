package com.codemy.course.module.course.service.impl;

import com.codemy.course.module.course.domain.Course;
import com.codemy.course.module.course.domain.Lesson;
import com.codemy.course.module.course.domain.Section;
import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.domain.enumeration.LessonStatus;
import com.codemy.course.module.course.mapper.CurriculumMapper;
import com.codemy.course.module.course.policy.CourseAccessPolicy;
import com.codemy.course.module.course.repository.CourseRepository;
import com.codemy.course.module.course.repository.LessonRepository;
import com.codemy.course.module.course.repository.SectionRepository;
import com.codemy.course.module.course.service.CurriculumService;
import com.codemy.course.module.course.service.dto.LessonDTO;
import com.codemy.course.module.course.service.dto.SectionDTO;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import com.codemy.course.security.AuthoritiesConstants;
import com.codemy.course.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.ConcurrencyFailureException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CurriculumServiceImpl implements CurriculumService {

    private static final String SECTION_ENTITY = "section";
    private static final String LESSON_ENTITY = "lesson";

    private final CourseRepository courseRepository;
    private final SectionRepository sectionRepository;
    private final LessonRepository lessonRepository;
    private final CurriculumMapper curriculumMapper;
    private final CourseAccessPolicy courseAccessPolicy;
    private final UserDirectoryPort userDirectoryPort;

    @Override
    @Transactional
    public SectionDTO createSection(Long courseId, SectionDTO dto) {
        Long actorUserId = resolveCurrentUserId(SECTION_ENTITY);
        boolean isAdmin = SecurityUtils.isCurrentUserInRole(AuthoritiesConstants.ADMIN);

        Course course = courseRepository.findById(courseId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy khóa học", SECTION_ENTITY, "coursenotfound"));
        if (!courseAccessPolicy.canModify(course, actorUserId, isAdmin)) {
            throw new DomainAlertException("Bạn không có quyền chỉnh sửa giáo trình khóa học này", SECTION_ENTITY, "forbidden");
        }
        Section section = curriculumMapper.toSectionEntity(dto);
        section.setId(null);
        section.setCourse(course);
        return curriculumMapper.toSectionDto(sectionRepository.save(section));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<SectionDTO> findSections(Long courseId, Pageable pageable) {
        Course course = courseRepository.findById(courseId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy khóa học", SECTION_ENTITY, "coursenotfound"));
        if (course.getStatus() != CourseStatus.PUBLISHED && !canAccessCourseContent(course)) {
            throw new DomainAlertException("Bạn không có quyền xem giáo trình khóa học chưa xuất bản", SECTION_ENTITY, "forbidden");
        }
        return sectionRepository.findAllByCourseIdOrderByOrderIndexAsc(courseId, pageable)
            .map(curriculumMapper::toSectionDto);
    }

    @Override
    @Transactional
    public SectionDTO updateSection(Long id, SectionDTO dto) {
        Long actorUserId = resolveCurrentUserId(SECTION_ENTITY);
        boolean isAdmin = SecurityUtils.isCurrentUserInRole(AuthoritiesConstants.ADMIN);

        Section section = sectionRepository.findOneWithCourseById(id)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy chương học", SECTION_ENTITY, "sectionnotfound"));
        if (!courseAccessPolicy.canModify(section.getCourse(), actorUserId, isAdmin)) {
            throw new DomainAlertException("Bạn không có quyền chỉnh sửa giáo trình khóa học này", SECTION_ENTITY, "forbidden");
        }
        if (dto.getVersion() != null && !dto.getVersion().equals(section.getVersion())) {
            throw new ConcurrencyFailureException("Chương học vừa được cập nhật bởi người khác");
        }
        if (dto.getTitle() != null) {
            section.setTitle(dto.getTitle());
        }
        if (dto.getOrderIndex() != null) {
            section.setOrderIndex(dto.getOrderIndex());
        }
        return curriculumMapper.toSectionDto(sectionRepository.save(section));
    }

    @Override
    @Transactional
    public void deleteSection(Long id) {
        Long actorUserId = resolveCurrentUserId(SECTION_ENTITY);
        boolean isAdmin = SecurityUtils.isCurrentUserInRole(AuthoritiesConstants.ADMIN);

        Section section = sectionRepository.findOneWithCourseById(id)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy chương học", SECTION_ENTITY, "sectionnotfound"));
        Course course = section.getCourse();
        if (!courseAccessPolicy.canModify(course, actorUserId, isAdmin)) {
            throw new DomainAlertException("Bạn không có quyền xóa chương học này", SECTION_ENTITY, "forbidden");
        }
        List<Lesson> lessons = lessonRepository.findAllBySectionIdOrderByOrderIndexAsc(id, Pageable.unpaged()).getContent();
        int removedDuration = lessons.stream()
            .mapToInt(lesson -> lesson.getDurationSeconds() != null ? lesson.getDurationSeconds() : 0)
            .sum();
        Instant now = Instant.now();
        for (Lesson lesson : lessons) {
            lesson.setDeletedAt(now);
        }
        lessonRepository.saveAll(lessons);
        section.setDeletedAt(now);
        sectionRepository.save(section);
        course.setTotalDurationSeconds(Math.max(0, course.getTotalDurationSeconds() - removedDuration));
        courseRepository.save(course);
    }

    @Override
    @Transactional
    public void reorderSections(Long courseId, List<Long> orderedIds) {
        Long actorUserId = resolveCurrentUserId(SECTION_ENTITY);
        boolean isAdmin = SecurityUtils.isCurrentUserInRole(AuthoritiesConstants.ADMIN);

        Course course = courseRepository.findById(courseId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy khóa học", SECTION_ENTITY, "coursenotfound"));
        if (!courseAccessPolicy.canModify(course, actorUserId, isAdmin)) {
            throw new DomainAlertException("Bạn không có quyền sắp xếp lại chương học", SECTION_ENTITY, "forbidden");
        }
        if (orderedIds == null || orderedIds.isEmpty()) {
            throw new DomainAlertException("Danh sách thứ tự chương học không được rỗng", SECTION_ENTITY, "emptyorder");
        }
        List<Section> sections = sectionRepository.findAllByCourseIdOrderByOrderIndexAsc(courseId);
        Map<Long, Section> sectionById = sections.stream()
            .collect(Collectors.toMap(Section::getId, Function.identity()));
        Set<Long> seenIds = new HashSet<>();
        for (int i = 0; i < orderedIds.size(); i++) {
            Long targetId = orderedIds.get(i);
            if (targetId == null || !seenIds.add(targetId) || !sectionById.containsKey(targetId)) {
                throw new DomainAlertException("Danh sách ID chương học không hợp lệ", SECTION_ENTITY, "invalidorder");
            }
            sectionById.get(targetId).setOrderIndex(i + 1);
        }
        sectionRepository.saveAll(sections);
    }

    @Override
    @Transactional
    public LessonDTO createLesson(Long sectionId, LessonDTO dto) {
        Long actorUserId = resolveCurrentUserId(LESSON_ENTITY);
        boolean isAdmin = SecurityUtils.isCurrentUserInRole(AuthoritiesConstants.ADMIN);

        Section section = sectionRepository.findOneWithCourseById(sectionId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy chương học", LESSON_ENTITY, "sectionnotfound"));
        Course course = section.getCourse();
        if (!courseAccessPolicy.canModify(course, actorUserId, isAdmin)) {
            throw new DomainAlertException("Bạn không có quyền chỉnh sửa bài học của khóa học này", LESSON_ENTITY, "forbidden");
        }
        Lesson lesson = curriculumMapper.toLessonEntity(dto);
        lesson.setId(null);
        lesson.setSection(section);
        Lesson saved = lessonRepository.save(lesson);

        int addedDuration = saved.getDurationSeconds() != null ? saved.getDurationSeconds() : 0;
        course.setTotalDurationSeconds(course.getTotalDurationSeconds() + addedDuration);
        courseRepository.save(course);

        return curriculumMapper.toLessonDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<LessonDTO> findLessons(Long sectionId, Pageable pageable) {
        Section section = sectionRepository.findOneWithCourseById(sectionId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy chương học", LESSON_ENTITY, "sectionnotfound"));
        Course course = section.getCourse();
        boolean privileged = canAccessCourseContent(course);
        if (course.getStatus() != CourseStatus.PUBLISHED && !privileged) {
            throw new DomainAlertException("Bạn không có quyền xem bài học chưa xuất bản", LESSON_ENTITY, "forbidden");
        }
        Page<Lesson> page = privileged
            ? lessonRepository.findAllBySectionIdOrderByOrderIndexAsc(sectionId, pageable)
            : lessonRepository.findAllBySectionIdAndStatusOrderByOrderIndexAsc(sectionId, LessonStatus.PUBLISHED, pageable);
        return page.map(lesson -> {
                LessonDTO dto = curriculumMapper.toLessonDto(lesson);
                if (!privileged && !Boolean.TRUE.equals(lesson.getFreePreview())) {
                    dto.setVideoUrl(null);
                }
                return dto;
            });
    }

    @Override
    @Transactional
    public LessonDTO updateLesson(Long id, LessonDTO dto) {
        Long actorUserId = resolveCurrentUserId(LESSON_ENTITY);
        boolean isAdmin = SecurityUtils.isCurrentUserInRole(AuthoritiesConstants.ADMIN);

        Lesson lesson = lessonRepository.findOneWithSectionAndCourseById(id)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy bài học", LESSON_ENTITY, "lessonnotfound"));
        Course course = lesson.getSection().getCourse();
        if (!courseAccessPolicy.canModify(course, actorUserId, isAdmin)) {
            throw new DomainAlertException("Bạn không có quyền chỉnh sửa bài học này", LESSON_ENTITY, "forbidden");
        }
        if (dto.getVersion() != null && !dto.getVersion().equals(lesson.getVersion())) {
            throw new ConcurrencyFailureException("Bài học vừa được cập nhật bởi người khác");
        }

        int oldDuration = lesson.getDurationSeconds() != null ? lesson.getDurationSeconds() : 0;
        if (dto.getTitle() != null) {
            lesson.setTitle(dto.getTitle());
        }
        if (dto.getDescription() != null) {
            lesson.setDescription(dto.getDescription());
        }
        if (dto.getVideoUrl() != null) {
            String trimmedUrl = dto.getVideoUrl().trim();
            lesson.setVideoUrl(trimmedUrl.isEmpty() ? null : trimmedUrl);
        }
        if (dto.getDurationSeconds() != null) {
            lesson.setDurationSeconds(dto.getDurationSeconds());
        }
        if (dto.getOrderIndex() != null) {
            lesson.setOrderIndex(dto.getOrderIndex());
        }
        if (dto.getFreePreview() != null) {
            lesson.setFreePreview(dto.getFreePreview());
        }
        if (dto.getStatus() != null) {
            lesson.setStatus(dto.getStatus());
        }
        Lesson saved = lessonRepository.save(lesson);
        int newDuration = saved.getDurationSeconds() != null ? saved.getDurationSeconds() : 0;
        if (newDuration != oldDuration) {
            course.setTotalDurationSeconds(Math.max(0, course.getTotalDurationSeconds() - oldDuration + newDuration));
            courseRepository.save(course);
        }
        return curriculumMapper.toLessonDto(saved);
    }

    @Override
    @Transactional
    public void deleteLesson(Long id) {
        Long actorUserId = resolveCurrentUserId(LESSON_ENTITY);
        boolean isAdmin = SecurityUtils.isCurrentUserInRole(AuthoritiesConstants.ADMIN);

        Lesson lesson = lessonRepository.findOneWithSectionAndCourseById(id)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy bài học", LESSON_ENTITY, "lessonnotfound"));
        Course course = lesson.getSection().getCourse();
        if (!courseAccessPolicy.canModify(course, actorUserId, isAdmin)) {
            throw new DomainAlertException("Bạn không có quyền xóa bài học này", LESSON_ENTITY, "forbidden");
        }
        int removedDuration = lesson.getDurationSeconds() != null ? lesson.getDurationSeconds() : 0;
        lesson.setDeletedAt(Instant.now());
        lessonRepository.save(lesson);
        course.setTotalDurationSeconds(Math.max(0, course.getTotalDurationSeconds() - removedDuration));
        courseRepository.save(course);
    }

    @Override
    @Transactional
    public void reorderLessons(Long sectionId, List<Long> orderedIds) {
        Long actorUserId = resolveCurrentUserId(LESSON_ENTITY);
        boolean isAdmin = SecurityUtils.isCurrentUserInRole(AuthoritiesConstants.ADMIN);

        Section section = sectionRepository.findOneWithCourseById(sectionId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy chương học", LESSON_ENTITY, "sectionnotfound"));
        if (!courseAccessPolicy.canModify(section.getCourse(), actorUserId, isAdmin)) {
            throw new DomainAlertException("Bạn không có quyền sắp xếp lại bài học", LESSON_ENTITY, "forbidden");
        }
        if (orderedIds == null || orderedIds.isEmpty()) {
            throw new DomainAlertException("Danh sách thứ tự bài học không được rỗng", LESSON_ENTITY, "emptyorder");
        }
        List<Lesson> lessons = lessonRepository.findAllBySectionIdOrderByOrderIndexAsc(sectionId, Pageable.unpaged()).getContent();
        Map<Long, Lesson> lessonById = lessons.stream()
            .collect(Collectors.toMap(Lesson::getId, Function.identity()));
        Set<Long> seenIds = new HashSet<>();
        for (int i = 0; i < orderedIds.size(); i++) {
            Long targetId = orderedIds.get(i);
            if (targetId == null || !seenIds.add(targetId) || !lessonById.containsKey(targetId)) {
                throw new DomainAlertException("Danh sách ID bài học không hợp lệ", LESSON_ENTITY, "invalidorder");
            }
            lessonById.get(targetId).setOrderIndex(i + 1);
        }
        lessonRepository.saveAll(lessons);
    }

    private boolean canAccessCourseContent(Course course) {
        return CourseAccessSupport.canManageCourse(course, courseAccessPolicy, userDirectoryPort);
    }

    private Long resolveCurrentUserId(String entityName) {
        return CourseAccessSupport.resolveCurrentUserId(entityName, userDirectoryPort);
    }
}
