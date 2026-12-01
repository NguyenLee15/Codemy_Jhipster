package com.codemy.course.module.review.usecase;

import com.codemy.course.module.course.port.CourseQueryPort;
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
import com.codemy.course.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class CreateReviewUseCase {

    private static final String ENTITY_NAME = "review";

    private final ReviewRepository reviewRepository;
    private final CourseQueryPort courseQueryPort;
    private final EnrollmentQueryPort enrollmentQueryPort;
    private final UserDirectoryPort userDirectoryPort;
    private final ReviewTransactionPublisher reviewTransactionPublisher;

    @Transactional
    public ReviewDTO upsertReview(Long courseId, CreateReviewRequest request) {
        String login = SecurityUtils.getCurrentUserLogin()
            .orElseThrow(() -> new DomainAlertException("Vui lòng đăng nhập để tiếp tục", ENTITY_NAME, "unauthenticated"));
        UserBasicInfo user = userDirectoryPort.findByLogin(login)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy thông tin người dùng", ENTITY_NAME, "usernotfound"));

        courseQueryPort.findById(courseId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy khóa học", ENTITY_NAME, "coursenotfound"));

        if (!enrollmentQueryPort.hasCourseAccess(user.getId(), courseId)) {
            throw new DomainAlertException("Bạn cần đăng ký khóa học trước khi đánh giá", ENTITY_NAME, "notenrolled");
        }

        Review review = reviewRepository.findOneByUserIdAndCourseId(user.getId(), courseId)
            .orElseGet(() -> {
                Review created = new Review();
                created.setUserId(user.getId());
                created.setCourseId(courseId);
                return created;
            });

        review.setRating(request.getRating());
        review.setComment(request.getComment());
        Review saved;
        try {
            saved = reviewRepository.saveAndFlush(review);
        } catch (DataIntegrityViolationException ex) {
            Review existing = reviewRepository.findOneByUserIdAndCourseId(user.getId(), courseId)
                .orElseThrow(() -> ex);
            existing.setRating(request.getRating());
            existing.setComment(request.getComment());
            saved = reviewRepository.save(existing);
        }

        publishUpdatedStats(courseId);

        return new ReviewDTO(
            saved.getId(),
            saved.getCourseId(),
            saved.getUserId(),
            formatName(user),
            saved.getRating(),
            saved.getComment(),
            saved.getCreatedDate()
        );
    }

    @Transactional(readOnly = true)
    public Page<ReviewDTO> findByCourse(Long courseId, Pageable pageable) {
        Page<Review> page = reviewRepository.findAllByCourseIdOrderByCreatedDateDesc(courseId, pageable);
        if (page.isEmpty()) {
            return Page.empty(pageable);
        }

        List<Long> userIds = page.getContent().stream()
            .map(Review::getUserId)
            .filter(Objects::nonNull)
            .distinct()
            .collect(Collectors.toList());

        Map<Long, UserBasicInfo> usersById = userIds.isEmpty()
            ? Collections.emptyMap()
            : userDirectoryPort.findByIds(userIds).stream()
                .collect(Collectors.toMap(UserBasicInfo::getId, Function.identity(), (a, b) -> a));

        return page.map(r -> {
            UserBasicInfo u = usersById.get(r.getUserId());
            return new ReviewDTO(
                r.getId(),
                r.getCourseId(),
                r.getUserId(),
                u != null ? formatName(u) : "Learner",
                r.getRating(),
                r.getComment(),
                r.getCreatedDate()
            );
        });
    }

    private void publishUpdatedStats(Long courseId) {
        List<Object[]> rows = reviewRepository.computeStatsByCourseId(courseId);
        BigDecimal avg = BigDecimal.ZERO;
        int count = 0;
        if (rows != null && !rows.isEmpty() && rows.get(0) != null) {
            Object[] row = rows.get(0);
            if (row[0] instanceof Number) {
                avg = BigDecimal.valueOf(((Number) row[0]).doubleValue()).setScale(2, RoundingMode.HALF_UP);
            }
            if (row[1] instanceof Number) {
                count = ((Number) row[1]).intValue();
            }
        }
        reviewTransactionPublisher.publishAfterCommit(new ReviewChangedEvent(courseId, avg, count));
    }

    private String formatName(UserBasicInfo user) {
        String full = ((user.getFirstName() != null ? user.getFirstName() : "") + " " +
            (user.getLastName() != null ? user.getLastName() : "")).trim();
        return full.isEmpty() ? user.getLogin() : full;
    }
}
