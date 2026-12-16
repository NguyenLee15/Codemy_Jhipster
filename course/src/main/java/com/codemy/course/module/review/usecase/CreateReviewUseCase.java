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
import com.codemy.course.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.function.Supplier;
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
    private TransactionTemplate transactionTemplate;

    @Autowired(required = false)
    void setTransactionTemplate(ObjectProvider<TransactionTemplate> provider) {
        this.transactionTemplate = provider != null ? provider.getIfAvailable() : null;
    }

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

        Review saved;
        try {
            saved = runInTx(() -> upsertAndPublish(user.getId(), courseId, request));
        } catch (DataIntegrityViolationException | ObjectOptimisticLockingFailureException ex) {
            saved = runInTx(() -> {
                Review existing = reviewRepository.findOneByUserIdAndCourseId(user.getId(), courseId)
                    .orElseGet(() -> {
                        int restored = reviewRepository.restoreSoftDeleted(
                            user.getId(),
                            courseId,
                            request.getRating(),
                            request.getComment()
                        );
                        if (restored > 0) {
                            return reviewRepository.findOneByUserIdAndCourseId(user.getId(), courseId)
                                .orElseThrow(() -> ex);
                        }
                        throw ex;
                    });
                existing.setRating(request.getRating());
                existing.setComment(request.getComment());
                Review updated = reviewRepository.save(existing);
                publishUpdatedStats(courseId);
                return updated;
            });
        }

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

    @Transactional
    public void deleteMyReview(Long courseId) {
        String login = SecurityUtils.getCurrentUserLogin()
            .orElseThrow(() -> new DomainAlertException("Vui lòng đăng nhập để tiếp tục", ENTITY_NAME, "unauthenticated"));
        UserBasicInfo user = userDirectoryPort.findByLogin(login)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy thông tin người dùng", ENTITY_NAME, "usernotfound"));

        Review review = reviewRepository.findOneByUserIdAndCourseId(user.getId(), courseId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy đánh giá của bạn", ENTITY_NAME, "notfound"));

        review.setDeletedAt(Instant.now());
        reviewRepository.saveAndFlush(review);
        publishUpdatedStats(courseId);
    }

    private Review upsertAndPublish(Long userId, Long courseId, CreateReviewRequest request) {
        Review review = reviewRepository.findOneByUserIdAndCourseId(userId, courseId)
            .orElseGet(() -> {
                Review created = new Review();
                created.setUserId(userId);
                created.setCourseId(courseId);
                return created;
            });

        review.setRating(request.getRating());
        review.setComment(request.getComment());
        Review saved = reviewRepository.saveAndFlush(review);
        publishUpdatedStats(courseId);
        return saved;
    }

    private <T> T runInTx(Supplier<T> action) {
        return transactionTemplate != null ? transactionTemplate.execute(status -> action.get()) : action.get();
    }

    @Transactional(readOnly = true)
    public Page<ReviewDTO> findByCourse(Long courseId, Pageable pageable) {
        CourseBasicInfo course = courseQueryPort.findById(courseId)
            .orElseThrow(() -> new DomainAlertException("Không tìm thấy khóa học", ENTITY_NAME, "coursenotfound"));
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw new DomainAlertException("Không thể xem đánh giá của khóa học chưa xuất bản", ENTITY_NAME, "forbidden");
        }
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
