package com.codemy.course.module.course.service.impl;

import com.codemy.course.module.course.domain.Course;
import com.codemy.course.module.course.domain.CoursePromotion;
import com.codemy.course.module.course.policy.CourseAccessPolicy;
import com.codemy.course.module.course.repository.CoursePromotionRepository;
import com.codemy.course.module.course.repository.CourseRepository;
import com.codemy.course.module.course.service.dto.CoursePromotionDTO;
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

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Collections;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CoursePromotionServiceImplTest {

    @Mock
    private CourseRepository courseRepository;

    @Mock
    private CoursePromotionRepository promotionRepository;

    @Mock
    private CourseAccessPolicy courseAccessPolicy;

    @Mock
    private UserDirectoryPort userDirectoryPort;

    @InjectMocks
    private CoursePromotionServiceImpl service;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void should_rejectPromotion_when_endAtBeforeStartAt() {
        CoursePromotionDTO dto = new CoursePromotionDTO();
        dto.setDiscountPercent(new BigDecimal("20.00"));
        dto.setStartAt(Instant.now().plus(2, ChronoUnit.DAYS));
        dto.setEndAt(Instant.now().plus(1, ChronoUnit.DAYS));

        assertThatThrownBy(() -> service.create(1L, dto))
            .isInstanceOf(DomainAlertException.class);
        verify(promotionRepository, never()).save(any());
    }

    @Test
    void should_createPromotion_when_validAndAuthorized() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("admin", "pw"));
        UserBasicInfo actor = new UserBasicInfo(1L, "admin", "A", "D", "a@codemy.dev", Collections.emptySet());
        Course course = new Course();
        course.setId(10L);

        when(userDirectoryPort.findByLogin("admin")).thenReturn(Optional.of(actor));
        when(courseRepository.findById(10L)).thenReturn(Optional.of(course));
        when(courseAccessPolicy.canModify(course, 1L, false)).thenReturn(true);
        when(promotionRepository.save(any(CoursePromotion.class))).thenAnswer(inv -> {
            CoursePromotion saved = inv.getArgument(0);
            saved.setId(55L);
            return saved;
        });

        CoursePromotionDTO dto = new CoursePromotionDTO();
        dto.setDiscountPercent(new BigDecimal("25.00"));
        dto.setStartAt(Instant.now());
        dto.setEndAt(Instant.now().plus(7, ChronoUnit.DAYS));

        CoursePromotionDTO result = service.create(10L, dto);

        assertThat(result.getId()).isEqualTo(55L);
        assertThat(result.getCourseId()).isEqualTo(10L);
        assertThat(result.getDiscountPercent()).isEqualByComparingTo("25.00");
    }

    @Test
    void should_updatePromotion_when_validAndAuthorized() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("admin", "pw"));
        UserBasicInfo actor = new UserBasicInfo(1L, "admin", "A", "D", "a@codemy.dev", Collections.emptySet());
        Course course = new Course();
        course.setId(10L);
        course.setTitle("Spring Boot");

        CoursePromotion existing = new CoursePromotion();
        existing.setId(55L);
        existing.setCourse(course);
        existing.setDiscountPercent(new BigDecimal("10.00"));
        existing.setStartAt(Instant.now());
        existing.setStatus(com.codemy.course.module.course.domain.enumeration.PromotionStatus.ACTIVE);

        when(userDirectoryPort.findByLogin("admin")).thenReturn(Optional.of(actor));
        when(promotionRepository.findById(55L)).thenReturn(Optional.of(existing));
        when(courseAccessPolicy.canModify(course, 1L, false)).thenReturn(true);
        when(promotionRepository.save(any(CoursePromotion.class))).thenAnswer(inv -> inv.getArgument(0));

        CoursePromotionDTO dto = new CoursePromotionDTO();
        dto.setCourseId(10L);
        dto.setDiscountPercent(new BigDecimal("35.00"));
        dto.setStartAt(Instant.now());
        dto.setEndAt(Instant.now().plus(5, ChronoUnit.DAYS));

        CoursePromotionDTO updated = service.update(55L, dto);

        assertThat(updated.getDiscountPercent()).isEqualByComparingTo("35.00");
        assertThat(service.findOne(55L)).isPresent();
    }
}
