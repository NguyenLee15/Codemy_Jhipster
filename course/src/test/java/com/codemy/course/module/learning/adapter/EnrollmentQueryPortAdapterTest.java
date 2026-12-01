package com.codemy.course.module.learning.adapter;

import com.codemy.course.module.learning.domain.enumeration.EnrollmentStatus;
import com.codemy.course.module.learning.repository.EnrollmentRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EnrollmentQueryPortAdapterTest {

    @Mock
    private EnrollmentRepository enrollmentRepository;

    @InjectMocks
    private EnrollmentQueryPortAdapter adapter;

    @Test
    void should_returnFalse_when_userIdOrCourseIdIsNull() {
        assertThat(adapter.hasActiveEnrollment(null, 10L)).isFalse();
        assertThat(adapter.hasActiveEnrollment(5L, null)).isFalse();
        verifyNoInteractions(enrollmentRepository);
    }

    @Test
    void should_returnTrue_when_activeEnrollmentExists() {
        when(enrollmentRepository.existsByUserIdAndCourseIdAndStatus(5L, 10L, EnrollmentStatus.ACTIVE))
            .thenReturn(true);

        assertThat(adapter.hasActiveEnrollment(5L, 10L)).isTrue();
    }
}
