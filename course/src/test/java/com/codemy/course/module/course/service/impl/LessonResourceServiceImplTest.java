package com.codemy.course.module.course.service.impl;

import com.codemy.course.module.course.domain.Course;
import com.codemy.course.module.course.domain.Lesson;
import com.codemy.course.module.course.domain.LessonResource;
import com.codemy.course.module.course.domain.Section;
import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.domain.enumeration.LessonStatus;
import com.codemy.course.module.course.domain.enumeration.ResourceType;
import com.codemy.course.module.course.policy.CourseAccessPolicy;
import com.codemy.course.module.course.repository.LessonRepository;
import com.codemy.course.module.course.repository.LessonResourceRepository;
import com.codemy.course.module.course.service.dto.LessonResourceDTO;
import com.codemy.course.module.learning.port.EnrollmentQueryPort;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Collections;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LessonResourceServiceImplTest {

    @Mock
    private LessonRepository lessonRepository;

    @Mock
    private LessonResourceRepository lessonResourceRepository;

    @Mock
    private CourseAccessPolicy courseAccessPolicy;

    @Mock
    private UserDirectoryPort userDirectoryPort;

    @Mock
    private EnrollmentQueryPort enrollmentQueryPort;

    @InjectMocks
    private LessonResourceServiceImpl service;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void should_returnResources_when_learnerIsEnrolledAndLessonIsNotPreview() {
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(
                "learner1",
                "pw",
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_LEARNER"))
            )
        );
        Lesson lesson = buildPublishedLesson(false);
        UserBasicInfo learner = new UserBasicInfo(20L, "learner1", "Learner", "One", "l@codemy.vn", Set.of("ROLE_LEARNER"));
        Pageable pageable = PageRequest.of(0, 10);
        LessonResource resource = buildResource(lesson);

        when(lessonRepository.findOneWithSectionAndCourseById(100L)).thenReturn(Optional.of(lesson));
        when(userDirectoryPort.findByLogin("learner1")).thenReturn(Optional.of(learner));
        when(courseAccessPolicy.canModify(lesson.getSection().getCourse(), 20L, false)).thenReturn(false);
        when(enrollmentQueryPort.hasCourseAccess(20L, 10L)).thenReturn(true);
        when(lessonResourceRepository.findAllByLessonId(100L, pageable))
            .thenReturn(new PageImpl<>(Collections.singletonList(resource)));

        Page<LessonResourceDTO> result = service.findByLesson(100L, pageable);

        assertThat(result.getContent()).hasSize(1);
        assertThat(result.getContent().get(0).getTitle()).isEqualTo("Slide PDF");
    }

    @Test
    void should_throwForbidden_when_learnerIsNotEnrolledAndLessonIsNotPreview() {
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(
                "learner1",
                "pw",
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_LEARNER"))
            )
        );
        Lesson lesson = buildPublishedLesson(false);
        UserBasicInfo learner = new UserBasicInfo(20L, "learner1", "Learner", "One", "l@codemy.vn", Set.of("ROLE_LEARNER"));
        Pageable pageable = PageRequest.of(0, 10);

        when(lessonRepository.findOneWithSectionAndCourseById(100L)).thenReturn(Optional.of(lesson));
        when(userDirectoryPort.findByLogin("learner1")).thenReturn(Optional.of(learner));
        when(courseAccessPolicy.canModify(lesson.getSection().getCourse(), 20L, false)).thenReturn(false);
        when(enrollmentQueryPort.hasCourseAccess(20L, 10L)).thenReturn(false);

        assertThatThrownBy(() -> service.findByLesson(100L, pageable))
            .isInstanceOf(DomainAlertException.class);
    }

    @Test
    void should_returnResources_when_anonymousUserViewsFreePreviewLesson() {
        Lesson lesson = buildPublishedLesson(true);
        Pageable pageable = PageRequest.of(0, 10);
        LessonResource resource = buildResource(lesson);

        when(lessonRepository.findOneWithSectionAndCourseById(100L)).thenReturn(Optional.of(lesson));
        when(lessonResourceRepository.findAllByLessonId(100L, pageable))
            .thenReturn(new PageImpl<>(Collections.singletonList(resource)));

        Page<LessonResourceDTO> result = service.findByLesson(100L, pageable);

        assertThat(result.getContent()).hasSize(1);
    }

    private Lesson buildPublishedLesson(boolean freePreview) {
        Course course = new Course();
        course.setId(10L);
        course.setInstructorId(99L);
        course.setStatus(CourseStatus.PUBLISHED);

        Section section = new Section();
        section.setId(50L);
        section.setCourse(course);

        Lesson lesson = new Lesson();
        lesson.setId(100L);
        lesson.setSection(section);
        lesson.setStatus(LessonStatus.PUBLISHED);
        lesson.setFreePreview(freePreview);
        return lesson;
    }

    private LessonResource buildResource(Lesson lesson) {
        LessonResource resource = new LessonResource();
        resource.setId(1L);
        resource.setLesson(lesson);
        resource.setTitle("Slide PDF");
        resource.setResourceUrl("https://cdn.codemy.vn/slide.pdf");
        resource.setResourceType(ResourceType.DOCUMENT_PDF);
        return resource;
    }
}
