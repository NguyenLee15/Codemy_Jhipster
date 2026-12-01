package com.codemy.course.module.learning.usecase;

import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.port.CourseQueryPort;
import com.codemy.course.module.course.port.dto.CourseBasicInfo;
import com.codemy.course.module.learning.domain.Enrollment;
import com.codemy.course.module.learning.domain.enumeration.EnrollmentStatus;
import com.codemy.course.module.learning.repository.EnrollmentRepository;
import com.codemy.course.module.learning.service.dto.EnrollmentDTO;
import com.codemy.course.module.shared.port.UserDirectoryPort;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import com.codemy.course.module.shared.exception.DomainAlertException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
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
class EnrollCourseUseCaseTest {

    @Mock
    private EnrollmentRepository enrollmentRepository;

    @Mock
    private CourseQueryPort courseQueryPort;

    @Mock
    private UserDirectoryPort userDirectoryPort;

    @InjectMocks
    private EnrollCourseUseCase enrollCourseUseCase;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void should_returnExistingEnrollment_when_alreadyEnrolled() {
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken("learner1", "pw")
        );
        UserBasicInfo user = new UserBasicInfo(5L, "learner1", "L", "1", "l1@codemy.dev", Collections.emptySet());
        CourseBasicInfo course = new CourseBasicInfo(10L, 1L, "Java", "java", BigDecimal.ZERO, CourseStatus.PUBLISHED);
        Enrollment existing = new Enrollment();
        existing.setId(99L);
        existing.setUserId(5L);
        existing.setCourseId(10L);
        existing.setStatus(EnrollmentStatus.ACTIVE);
        existing.setEnrolledAt(Instant.now());

        when(userDirectoryPort.findByLogin("learner1")).thenReturn(Optional.of(user));
        when(courseQueryPort.findById(10L)).thenReturn(Optional.of(course));
        when(enrollmentRepository.findOneByUserIdAndCourseId(5L, 10L)).thenReturn(Optional.of(existing));

        EnrollmentDTO result = enrollCourseUseCase.enrollCurrentUser(10L);

        assertThat(result.getId()).isEqualTo(99L);
        verify(enrollmentRepository, never()).save(any());
    }

    @Test
    void should_rejectEnrollment_when_courseIsDraft() {
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken("learner1", "pw")
        );
        UserBasicInfo user = new UserBasicInfo(5L, "learner1", "L", "1", "l1@codemy.dev", Collections.emptySet());
        CourseBasicInfo draftCourse = new CourseBasicInfo(10L, 1L, "Draft", "draft", BigDecimal.TEN, CourseStatus.DRAFT);

        when(userDirectoryPort.findByLogin("learner1")).thenReturn(Optional.of(user));
        when(courseQueryPort.findById(10L)).thenReturn(Optional.of(draftCourse));

        assertThatThrownBy(() -> enrollCourseUseCase.enrollCurrentUser(10L))
            .isInstanceOf(DomainAlertException.class);
        verify(enrollmentRepository, never()).save(any());
    }

    @Test
    void should_rejectEnrollment_when_courseIsPaid() {
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken("learner1", "pw")
        );
        UserBasicInfo user = new UserBasicInfo(5L, "learner1", "L", "1", "l1@codemy.dev", Collections.emptySet());
        CourseBasicInfo paidCourse = new CourseBasicInfo(10L, 1L, "Paid", "paid", new BigDecimal("199000"), CourseStatus.PUBLISHED);

        when(userDirectoryPort.findByLogin("learner1")).thenReturn(Optional.of(user));
        when(courseQueryPort.findById(10L)).thenReturn(Optional.of(paidCourse));

        assertThatThrownBy(() -> enrollCourseUseCase.enrollCurrentUser(10L))
            .isInstanceOf(DomainAlertException.class);
        verify(enrollmentRepository, never()).save(any());
    }
}
