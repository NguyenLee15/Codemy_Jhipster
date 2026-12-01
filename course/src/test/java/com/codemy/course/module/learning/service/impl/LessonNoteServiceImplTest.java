package com.codemy.course.module.learning.service.impl;

import com.codemy.course.module.course.port.CourseQueryPort;
import com.codemy.course.module.learning.domain.LessonNote;
import com.codemy.course.module.learning.port.EnrollmentQueryPort;
import com.codemy.course.module.learning.repository.LessonNoteRepository;
import com.codemy.course.module.learning.service.dto.LessonNoteDTO;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Collections;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LessonNoteServiceImplTest {

    @Mock
    private LessonNoteRepository lessonNoteRepository;

    @Mock
    private CourseQueryPort courseQueryPort;

    @Mock
    private EnrollmentQueryPort enrollmentQueryPort;

    @Mock
    private UserDirectoryPort userDirectoryPort;

    private LessonNoteServiceImpl service;

    @org.junit.jupiter.api.BeforeEach
    void setUp() {
        service = new LessonNoteServiceImpl(
            lessonNoteRepository,
            new LearningAccessSupport(courseQueryPort, enrollmentQueryPort, userDirectoryPort)
        );
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void should_rejectUpsert_when_lessonDoesNotBelongToCourse() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("learner1", "pw"));
        UserBasicInfo user = new UserBasicInfo(5L, "learner1", "L", "1", "l1@codemy.dev", Collections.emptySet());
        when(userDirectoryPort.findByLogin("learner1")).thenReturn(Optional.of(user));
        when(enrollmentQueryPort.hasCourseAccess(5L, 10L)).thenReturn(true);
        when(courseQueryPort.existsLessonInCourse(10L, 999L)).thenReturn(false);

        assertThatThrownBy(() -> service.upsert(10L, 999L, "My note"))
            .isInstanceOf(DomainAlertException.class);
        verify(lessonNoteRepository, never()).save(any());
    }

    @Test
    void should_upsertNote_when_enrolledAndLessonValid() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("learner1", "pw"));
        UserBasicInfo user = new UserBasicInfo(5L, "learner1", "L", "1", "l1@codemy.dev", Collections.emptySet());

        LessonNote saved = new LessonNote();
        saved.setId(7L);
        saved.setUserId(5L);
        saved.setCourseId(10L);
        saved.setLessonId(100L);
        saved.setContent("Key takeaway");

        when(userDirectoryPort.findByLogin("learner1")).thenReturn(Optional.of(user));
        when(enrollmentQueryPort.hasCourseAccess(5L, 10L)).thenReturn(true);
        when(courseQueryPort.existsLessonInCourse(10L, 100L)).thenReturn(true);
        when(lessonNoteRepository.findOneByUserIdAndCourseIdAndLessonId(5L, 10L, 100L)).thenReturn(Optional.empty());
        when(lessonNoteRepository.saveAndFlush(any(LessonNote.class))).thenReturn(saved);

        LessonNoteDTO result = service.upsert(10L, 100L, "Key takeaway");

        assertThat(result.getId()).isEqualTo(7L);
        assertThat(result.getContent()).isEqualTo("Key takeaway");
    }
}
