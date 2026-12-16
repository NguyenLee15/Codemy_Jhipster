package com.codemy.course.module.review.usecase;

import com.codemy.course.module.course.domain.enumeration.CourseStatus;
import com.codemy.course.module.course.port.CourseQueryPort;
import com.codemy.course.module.course.port.dto.CourseBasicInfo;
import com.codemy.course.module.learning.port.EnrollmentQueryPort;
import com.codemy.course.module.review.domain.Review;
import com.codemy.course.module.review.repository.ReviewRepository;
import com.codemy.course.module.review.service.dto.CreateReviewRequest;
import com.codemy.course.module.review.service.dto.ReviewDTO;
import com.codemy.course.module.review.transaction.ReviewTransactionPublisher;
import com.codemy.course.module.shared.event.ReviewChangedEvent;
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
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CreateReviewUseCaseTest {

    @Mock
    private ReviewRepository reviewRepository;

    @Mock
    private CourseQueryPort courseQueryPort;

    @Mock
    private EnrollmentQueryPort enrollmentQueryPort;

    @Mock
    private UserDirectoryPort userDirectoryPort;

    @Mock
    private ReviewTransactionPublisher reviewTransactionPublisher;

    @InjectMocks
    private CreateReviewUseCase useCase;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void should_rejectReview_when_userNotEnrolled() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("learner1", "pw"));
        UserBasicInfo user = new UserBasicInfo(5L, "learner1", "L", "1", "l1@codemy.dev", Collections.emptySet());
        CourseBasicInfo course = new CourseBasicInfo(10L, 1L, "Java", "java", BigDecimal.TEN, CourseStatus.PUBLISHED);

        when(userDirectoryPort.findByLogin("learner1")).thenReturn(Optional.of(user));
        when(courseQueryPort.findById(10L)).thenReturn(Optional.of(course));
        when(enrollmentQueryPort.hasCourseAccess(5L, 10L)).thenReturn(false);

        CreateReviewRequest req = new CreateReviewRequest();
        req.setRating(5);
        req.setComment("Great");

        assertThatThrownBy(() -> useCase.upsertReview(10L, req))
            .isInstanceOf(DomainAlertException.class);
        verify(reviewRepository, never()).save(any());
    }

    @Test
    void should_upsertReviewAndPublishStats_when_enrolled() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("learner1", "pw"));
        UserBasicInfo user = new UserBasicInfo(5L, "learner1", "Nguyen", "An", "l1@codemy.dev", Collections.emptySet());
        CourseBasicInfo course = new CourseBasicInfo(10L, 1L, "Java", "java", BigDecimal.TEN, CourseStatus.PUBLISHED);

        when(userDirectoryPort.findByLogin("learner1")).thenReturn(Optional.of(user));
        when(courseQueryPort.findById(10L)).thenReturn(Optional.of(course));
        when(enrollmentQueryPort.hasCourseAccess(5L, 10L)).thenReturn(true);
        when(reviewRepository.findOneByUserIdAndCourseId(5L, 10L)).thenReturn(Optional.empty());
        when(reviewRepository.saveAndFlush(any(Review.class))).thenAnswer(inv -> {
            Review r = inv.getArgument(0);
            r.setId(42L);
            return r;
        });
        when(reviewRepository.computeStatsByCourseId(10L))
            .thenReturn(Collections.singletonList(new Object[]{4.5d, 2L}));

        CreateReviewRequest req = new CreateReviewRequest();
        req.setRating(5);
        req.setComment("Solid!");

        ReviewDTO result = useCase.upsertReview(10L, req);

        assertThat(result.getId()).isEqualTo(42L);
        assertThat(result.getReviewerName()).isEqualTo("Nguyen An");
        verify(reviewTransactionPublisher).publishAfterCommit(any());
    }

    @Test
    void should_enrichReviewerNamesInBatch_when_listingCourseReviews() {
        Review review = new Review();
        review.setId(1L);
        review.setCourseId(10L);
        review.setUserId(5L);
        review.setRating(5);
        review.setComment("Good");

        Page<Review> page = new PageImpl<>(Collections.singletonList(review));
        UserBasicInfo user = new UserBasicInfo(5L, "learner1", "Tran", "Binh", "l1@codemy.dev", Collections.emptySet());

        CourseBasicInfo course = new CourseBasicInfo(10L, 1L, "Java", "java", BigDecimal.TEN, CourseStatus.PUBLISHED);

        when(courseQueryPort.findById(10L)).thenReturn(Optional.of(course));
        when(reviewRepository.findAllByCourseIdOrderByCreatedDateDesc(10L, PageRequest.of(0, 10))).thenReturn(page);
        when(userDirectoryPort.findByIds(Collections.singletonList(5L))).thenReturn(Collections.singletonList(user));

        Page<ReviewDTO> result = useCase.findByCourse(10L, PageRequest.of(0, 10));

        assertThat(result.getContent()).hasSize(1);
        assertThat(result.getContent().get(0).getReviewerName()).isEqualTo("Tran Binh");
    }

    @Test
    void should_softDeleteReviewAndPublishStats_when_deleteMyReview() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("learner1", "pw"));
        UserBasicInfo user = new UserBasicInfo(5L, "learner1", "Tran", "Binh", "l1@codemy.dev", Collections.emptySet());
        Review existing = new Review();
        existing.setId(99L);
        existing.setUserId(5L);
        existing.setCourseId(10L);
        existing.setRating(5);

        when(userDirectoryPort.findByLogin("learner1")).thenReturn(Optional.of(user));
        when(reviewRepository.findOneByUserIdAndCourseId(5L, 10L)).thenReturn(Optional.of(existing));
        when(reviewRepository.saveAndFlush(any(Review.class))).thenAnswer(inv -> inv.getArgument(0));
        when(reviewRepository.computeStatsByCourseId(10L)).thenReturn(Collections.emptyList());

        useCase.deleteMyReview(10L);

        assertThat(existing.getDeletedAt()).isNotNull();
        verify(reviewTransactionPublisher).publishAfterCommit(any(ReviewChangedEvent.class));
    }
}
