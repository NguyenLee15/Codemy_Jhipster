package com.codemy.course.module.learning.usecase;

import com.codemy.course.module.learning.domain.LessonProgress;
import com.codemy.course.module.learning.repository.LessonProgressRepository;
import com.codemy.course.module.learning.service.dto.LessonProgressDTO;
import com.codemy.course.module.learning.service.dto.UpdateLessonProgressRequest;
import com.codemy.course.module.learning.service.impl.LearningAccessSupport;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Component
@RequiredArgsConstructor
public class UpdateLessonProgressUseCase {

    private static final String ENTITY_NAME = "lessonProgress";

    private final LearningAccessSupport learningAccessSupport;
    private final LessonProgressRepository lessonProgressRepository;

    @Transactional
    public LessonProgressDTO execute(Long courseId, Long lessonId, UpdateLessonProgressRequest request) {
        UserBasicInfo user = learningAccessSupport.resolveEnrolledUserAndVerifyLesson(courseId, lessonId, ENTITY_NAME);

        LessonProgress progress = lessonProgressRepository.findOneByUserIdAndLessonId(user.getId(), lessonId)
            .orElseGet(() -> {
                LessonProgress created = new LessonProgress();
                created.setUserId(user.getId());
                created.setCourseId(courseId);
                created.setLessonId(lessonId);
                return created;
            });

        applyProgressUpdate(progress, request);

        LessonProgress saved;
        try {
            saved = lessonProgressRepository.saveAndFlush(progress);
        } catch (DataIntegrityViolationException ex) {
            LessonProgress existing = lessonProgressRepository.findOneByUserIdAndLessonId(user.getId(), lessonId)
                .orElseThrow(() -> ex);
            applyProgressUpdate(existing, request);
            saved = lessonProgressRepository.save(existing);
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
