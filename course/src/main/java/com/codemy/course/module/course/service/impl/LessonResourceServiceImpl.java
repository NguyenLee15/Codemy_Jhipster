package com.codemy.course.module.course.service.impl;

import com.codemy.course.module.course.domain.Course;
import com.codemy.course.module.course.domain.Lesson;
import com.codemy.course.module.course.domain.LessonResource;
import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.domain.enumeration.LessonStatus;
import com.codemy.course.module.course.policy.CourseAccessPolicy;
import com.codemy.course.module.course.repository.LessonRepository;
import com.codemy.course.module.course.repository.LessonResourceRepository;
import com.codemy.course.module.course.service.LessonResourceService;
import com.codemy.course.module.course.service.dto.LessonResourceDTO;
import com.codemy.course.module.learning.port.EnrollmentQueryPort;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import com.codemy.course.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class LessonResourceServiceImpl implements LessonResourceService {

    private static final String ENTITY_NAME = "lessonResource";

    private final LessonRepository lessonRepository;
    private final LessonResourceRepository lessonResourceRepository;
    private final CourseAccessPolicy courseAccessPolicy;
    private final UserDirectoryPort userDirectoryPort;
    private final EnrollmentQueryPort enrollmentQueryPort;

    /**
     * Thêm tài nguyên đính kèm cho bài học (chỉ admin hoặc giảng viên sở hữu khóa học).
     */
    @Override
    @Transactional
    public LessonResourceDTO create(Long lessonId, LessonResourceDTO dto) {
        Lesson lesson = lessonRepository.findOneWithSectionAndCourseById(lessonId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy bài học", ENTITY_NAME, "lessonnotfound"));
        Course course = lesson.getSection().getCourse();

        CourseAccessSupport.assertCanModify(
            course,
            ENTITY_NAME,
            "Bạn không có quyền thêm tài nguyên cho bài học này",
            courseAccessPolicy,
            userDirectoryPort
        );

        LessonResource entity = new LessonResource();
        entity.setLesson(lesson);
        entity.setTitle(dto.getTitle());
        entity.setResourceUrl(dto.getResourceUrl());
        entity.setResourceType(dto.getResourceType());

        return toDto(lessonResourceRepository.save(entity));
    }

    /**
     * Lấy danh sách tài nguyên của bài học (cho phép admin/giảng viên sở hữu, học viên đã đăng ký, hoặc bài học PUBLISHED có freePreview = true).
     */
    @Override
    @Transactional(readOnly = true)
    public Page<LessonResourceDTO> findByLesson(Long lessonId, Pageable pageable) {
        Lesson lesson = lessonRepository.findOneWithSectionAndCourseById(lessonId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy bài học", ENTITY_NAME, "lessonnotfound"));
        Course course = lesson.getSection().getCourse();
        boolean privileged = CourseAccessSupport.canManageCourse(course, courseAccessPolicy, userDirectoryPort);
        boolean publishedLesson = course.getStatus() == CourseStatus.PUBLISHED
            && lesson.getStatus() == LessonStatus.PUBLISHED;
        boolean publicFreePreview = publishedLesson && Boolean.TRUE.equals(lesson.getFreePreview());
        boolean enrolledLearner = publishedLesson && isEnrolledLearner(course.getId());
        if (!privileged && !publicFreePreview && !enrolledLearner) {
            throw new DomainAlertException("Bạn không có quyền truy cập tài nguyên bài học này", ENTITY_NAME, "forbidden");
        }
        return lessonResourceRepository.findAllByLessonId(lessonId, pageable).map(this::toDto);
    }

    /**
     * Cập nhật thông tin tài nguyên đính kèm của bài học.
     */
    @Override
    @Transactional
    public LessonResourceDTO update(Long id, LessonResourceDTO dto) {
        LessonResource entity = lessonResourceRepository.findOneWithCourseById(id)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy tài nguyên bài học", ENTITY_NAME, "notfound"));
        Course course = entity.getLesson().getSection().getCourse();

        CourseAccessSupport.assertCanModify(
            course,
            ENTITY_NAME,
            "Bạn không có quyền chỉnh sửa tài nguyên bài học này",
            courseAccessPolicy,
            userDirectoryPort
        );

        entity.setTitle(dto.getTitle());
        entity.setResourceUrl(dto.getResourceUrl());
        entity.setResourceType(dto.getResourceType());
        return toDto(lessonResourceRepository.save(entity));
    }

    /**
     * Xóa tài nguyên đính kèm của bài học.
     */
    @Override
    @Transactional
    public void delete(Long id) {
        LessonResource entity = lessonResourceRepository.findOneWithCourseById(id)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy tài nguyên bài học", ENTITY_NAME, "notfound"));
        Course course = entity.getLesson().getSection().getCourse();

        CourseAccessSupport.assertCanModify(
            course,
            ENTITY_NAME,
            "Bạn không có quyền xóa tài nguyên bài học này",
            courseAccessPolicy,
            userDirectoryPort
        );

        lessonResourceRepository.delete(entity);
    }

    private boolean isEnrolledLearner(Long courseId) {
        if (!SecurityUtils.isAuthenticated()) {
            return false;
        }
        return SecurityUtils.getCurrentUserLogin()
            .flatMap(userDirectoryPort::findByLogin)
            .map(actor -> enrollmentQueryPort.hasCourseAccess(actor.getId(), courseId))
            .orElse(false);
    }

    private LessonResourceDTO toDto(LessonResource entity) {
        LessonResourceDTO dto = new LessonResourceDTO();
        dto.setId(entity.getId());
        dto.setLessonId(entity.getLesson().getId());
        dto.setTitle(entity.getTitle());
        dto.setResourceUrl(entity.getResourceUrl());
        dto.setResourceType(entity.getResourceType());
        dto.setCreatedAt(entity.getCreatedAt());
        return dto;
    }
}
