package com.codemy.course.module.learning.usecase;

import com.codemy.course.module.learning.domain.LessonProgress;
import com.codemy.course.module.learning.repository.LessonProgressRepository;
import com.codemy.course.module.learning.service.dto.LessonProgressDTO;
import com.codemy.course.module.learning.service.dto.UpdateLessonProgressRequest;
import com.codemy.course.module.learning.service.impl.LearningAccessSupport;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.function.Supplier;

@Component
@RequiredArgsConstructor
public class UpdateLessonProgressUseCase {

    private static final String ENTITY_NAME = "lessonProgress";

    private final LearningAccessSupport learningAccessSupport;
    private final LessonProgressRepository lessonProgressRepository;
    private TransactionTemplate transactionTemplate;

    @Autowired(required = false)
    void setTransactionTemplate(ObjectProvider<TransactionTemplate> provider) {
        this.transactionTemplate = provider != null ? provider.getIfAvailable() : null;
    }

    public LessonProgressDTO execute(Long courseId, Long lessonId, UpdateLessonProgressRequest request) {
        UserBasicInfo user = learningAccessSupport.resolveEnrolledUserAndVerifyLesson(courseId, lessonId, ENTITY_NAME);

        LessonProgress saved;
        try {
            saved = runInTx(() -> createOrUpdateProgress(user.getId(), courseId, lessonId, request));
        } catch (DataIntegrityViolationException | ObjectOptimisticLockingFailureException ex) {
            saved = runInTx(() -> {
                LessonProgress existing = lessonProgressRepository.findOneByUserIdAndLessonId(user.getId(), lessonId)
                    .orElseThrow(() -> ex);
                applyProgressUpdate(existing, request);
                return lessonProgressRepository.save(existing);
            });
        }
        return new LessonProgressDTO(
            saved.getId(),
            saved.getCourseId(),
            saved.getLessonId(),
            saved.getCompleted(),
            saved.getLastPositionSeconds(),
            saved.getCompletedAt()
        );
    }

    private LessonProgress createOrUpdateProgress(
        Long userId,
        Long courseId,
        Long lessonId,
        UpdateLessonProgressRequest request
    ) {
        LessonProgress progress = lessonProgressRepository.findOneByUserIdAndLessonId(userId, lessonId)
            .orElseGet(() -> {
                LessonProgress created = new LessonProgress();
                created.setUserId(userId);
                created.setCourseId(courseId);
                created.setLessonId(lessonId);
                return created;
            });
        applyProgressUpdate(progress, request);
        return lessonProgressRepository.saveAndFlush(progress);
    }

    private <T> T runInTx(Supplier<T> action) {
        return transactionTemplate != null ? transactionTemplate.execute(status -> action.get()) : action.get();
    }

    private void applyProgressUpdate(LessonProgress progress, UpdateLessonProgressRequest request) {
        if (request.getLastPositionSeconds() != null) {
            progress.setLastPositionSeconds(Math.max(0, request.getLastPositionSeconds()));
        }
        if (Boolean.TRUE.equals(request.getCompleted()) && !Boolean.TRUE.equals(progress.getCompleted())) {
            progress.setCompleted(true);
            progress.setCompletedAt(Instant.now());
        } else if (Boolean.FALSE.equals(request.getCompleted()) && Boolean.TRUE.equals(progress.getCompleted())) {
            progress.setCompleted(false);
            progress.setCompletedAt(null);
        }
    }
}
