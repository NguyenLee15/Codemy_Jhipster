package com.codemy.course.module.learning.usecase;

import com.codemy.course.module.course.port.CourseQueryPort;
import com.codemy.course.module.learning.domain.LessonProgress;
import com.codemy.course.module.learning.port.EnrollmentQueryPort;
import com.codemy.course.module.learning.repository.LessonProgressRepository;
import com.codemy.course.module.learning.service.dto.LessonProgressDTO;
import com.codemy.course.module.learning.service.dto.UpdateLessonProgressRequest;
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

import java.time.Instant;
import java.util.Collections;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UpdateLessonProgressUseCaseTest {

    @Mock
    private CourseQueryPort courseQueryPort;

    @Mock
    private EnrollmentQueryPort enrollmentQueryPort;

    @Mock
    private UserDirectoryPort userDirectoryPort;

    @Mock
    private LessonProgressRepository lessonProgressRepository;

    private UpdateLessonProgressUseCase useCase;

    @org.junit.jupiter.api.BeforeEach
    void setUp() {
        useCase = new UpdateLessonProgressUseCase(
            new com.codemy.course.module.learning.service.impl.LearningAccessSupport(
                courseQueryPort,
                enrollmentQueryPort,
                userDirectoryPort
            ),
            lessonProgressRepository
        );
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void should_rejectProgress_when_userNotEnrolled() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("learner1", "pw"));
        UserBasicInfo user = new UserBasicInfo(5L, "learner1", "L", "1", "l1@codemy.dev", Collections.emptySet());
        when(userDirectoryPort.findByLogin("learner1")).thenReturn(Optional.of(user));
        when(enrollmentQueryPort.hasCourseAccess(5L, 10L)).thenReturn(false);

        UpdateLessonProgressRequest req = new UpdateLessonProgressRequest();
        req.setLastPositionSeconds(30);

        assertThatThrownBy(() -> useCase.execute(10L, 100L, req))
            .isInstanceOf(DomainAlertException.class);
        verify(lessonProgressRepository, never()).save(any());
    }

    @Test
    void should_preserveCompletedAt_when_alreadyCompleted() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("learner1", "pw"));
        UserBasicInfo user = new UserBasicInfo(5L, "learner1", "L", "1", "l1@codemy.dev", Collections.emptySet());
        Instant originalCompletedAt = Instant.parse("2026-11-27T10:00:00Z");

        LessonProgress existing = new LessonProgress();
        existing.setId(50L);
        existing.setUserId(5L);
        existing.setCourseId(10L);
        existing.setLessonId(100L);
        existing.setCompleted(true);
        existing.setCompletedAt(originalCompletedAt);
        existing.setLastPositionSeconds(50);

        when(userDirectoryPort.findByLogin("learner1")).thenReturn(Optional.of(user));
        when(enrollmentQueryPort.hasCourseAccess(5L, 10L)).thenReturn(true);
        when(courseQueryPort.existsLessonInCourse(10L, 100L)).thenReturn(true);
        when(lessonProgressRepository.findOneByUserIdAndLessonId(5L, 100L)).thenReturn(Optional.of(existing));
        when(lessonProgressRepository.saveAndFlush(existing)).thenReturn(existing);

        UpdateLessonProgressRequest req = new UpdateLessonProgressRequest();
        req.setLastPositionSeconds(90);
        req.setCompleted(true);

        LessonProgressDTO result = useCase.execute(10L, 100L, req);

        assertThat(result.getCompletedAt()).isEqualTo(originalCompletedAt);
        assertThat(result.getLastPositionSeconds()).isEqualTo(90);
    }
}
