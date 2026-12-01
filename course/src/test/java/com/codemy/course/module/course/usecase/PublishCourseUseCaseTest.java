package com.codemy.course.module.course.usecase;

import com.codemy.course.module.course.domain.Course;
import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.domain.enumeration.LessonStatus;
import com.codemy.course.module.course.mapper.CourseMapper;
import com.codemy.course.module.course.policy.CourseAccessPolicy;
import com.codemy.course.module.course.repository.CourseRepository;
import com.codemy.course.module.course.repository.LessonRepository;
import com.codemy.course.module.course.service.dto.CourseDTO;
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
class PublishCourseUseCaseTest {

    @Mock
    private CourseRepository courseRepository;

    @Mock
    private LessonRepository lessonRepository;

    @Mock
    private UserDirectoryPort userDirectoryPort;

    @Mock
    private CourseAccessPolicy courseAccessPolicy;

    @Mock
    private CourseMapper courseMapper;

    @InjectMocks
    private PublishCourseUseCase publishCourseUseCase;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void should_rejectPublish_when_noPublishedLessonExists() {
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken("inst1", "pw")
        );
        UserBasicInfo actor = new UserBasicInfo(10L, "inst1", "I", "1", "i@codemy.dev", Collections.emptySet());
        Course course = new Course();
        course.setId(1L);
        course.setInstructorId(10L);
        course.setStatus(CourseStatus.DRAFT);

        when(userDirectoryPort.findByLogin("inst1")).thenReturn(Optional.of(actor));
        when(courseRepository.findOneWithCategoryById(1L)).thenReturn(Optional.of(course));
        when(courseAccessPolicy.canModify(course, 10L, false)).thenReturn(true);
        when(lessonRepository.countBySectionCourseIdAndStatus(1L, LessonStatus.PUBLISHED)).thenReturn(0L);

        assertThatThrownBy(() -> publishCourseUseCase.execute(1L))
            .isInstanceOf(DomainAlertException.class);
        verify(courseRepository, never()).save(any());
    }

    @Test
    void should_publishCourse_when_ownerAndHasPublishedLesson() {
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken("inst1", "pw")
        );
        UserBasicInfo actor = new UserBasicInfo(10L, "inst1", "I", "1", "i@codemy.dev", Collections.emptySet());
        Course course = new Course();
        course.setId(1L);
        course.setInstructorId(10L);
        course.setStatus(CourseStatus.DRAFT);
        CourseDTO expectedDto = new CourseDTO();
        expectedDto.setId(1L);
        expectedDto.setStatus(CourseStatus.PUBLISHED);

        when(userDirectoryPort.findByLogin("inst1")).thenReturn(Optional.of(actor));
        when(courseRepository.findOneWithCategoryById(1L)).thenReturn(Optional.of(course));
        when(courseAccessPolicy.canModify(course, 10L, false)).thenReturn(true);
        when(lessonRepository.countBySectionCourseIdAndStatus(1L, LessonStatus.PUBLISHED)).thenReturn(2L);
        when(courseRepository.save(course)).thenReturn(course);
        when(courseMapper.toDto(course)).thenReturn(expectedDto);

        CourseDTO result = publishCourseUseCase.execute(1L);

        assertThat(result.getStatus()).isEqualTo(CourseStatus.PUBLISHED);
        assertThat(course.getStatus()).isEqualTo(CourseStatus.PUBLISHED);
    }
}
