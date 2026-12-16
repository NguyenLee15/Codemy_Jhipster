package com.codemy.course.module.learning.service.impl;

import com.codemy.course.module.learning.domain.LessonNote;
import com.codemy.course.module.learning.repository.LessonNoteRepository;
import com.codemy.course.module.learning.service.LessonNoteService;
import com.codemy.course.module.learning.service.dto.LessonNoteDTO;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.Optional;
import java.util.function.Supplier;

@Service
@RequiredArgsConstructor
public class LessonNoteServiceImpl implements LessonNoteService {

    private static final String ENTITY_NAME = "lessonNote";

    private final LessonNoteRepository lessonNoteRepository;
    private final LearningAccessSupport learningAccessSupport;
    private TransactionTemplate transactionTemplate;

    @Autowired(required = false)
    void setTransactionTemplate(ObjectProvider<TransactionTemplate> provider) {
        this.transactionTemplate = provider != null ? provider.getIfAvailable() : null;
    }

    @Override
    public LessonNoteDTO upsert(Long courseId, Long lessonId, String content) {
        UserBasicInfo user = learningAccessSupport.resolveEnrolledUserAndVerifyLesson(courseId, lessonId, ENTITY_NAME);

        try {
            return runInTx(() -> upsertNote(user.getId(), courseId, lessonId, content));
        } catch (DataIntegrityViolationException | ObjectOptimisticLockingFailureException ex) {
            return runInTx(() -> {
                LessonNote existing = lessonNoteRepository
                    .findOneByUserIdAndLessonId(user.getId(), lessonId)
                    .orElseThrow(() -> ex);
                existing.setCourseId(courseId);
                existing.setContent(content);
                return toDto(lessonNoteRepository.save(existing));
            });
        }
    }

    private LessonNoteDTO upsertNote(Long userId, Long courseId, Long lessonId, String content) {
        LessonNote note = lessonNoteRepository.findOneByUserIdAndLessonId(userId, lessonId)
            .orElseGet(() -> {
                LessonNote created = new LessonNote();
                created.setUserId(userId);
                created.setCourseId(courseId);
                created.setLessonId(lessonId);
                return created;
            });
        note.setCourseId(courseId);
        note.setContent(content);
        return toDto(lessonNoteRepository.saveAndFlush(note));
    }

    private <T> T runInTx(Supplier<T> action) {
        return transactionTemplate != null ? transactionTemplate.execute(status -> action.get()) : action.get();
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<LessonNoteDTO> findOne(Long courseId, Long lessonId) {
        UserBasicInfo user = learningAccessSupport.resolveEnrolledUserAndVerifyLesson(courseId, lessonId, ENTITY_NAME);
        return lessonNoteRepository.findOneByUserIdAndCourseIdAndLessonId(user.getId(), courseId, lessonId)
            .map(this::toDto);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<LessonNoteDTO> findAllByCourse(Long courseId, Pageable pageable) {
        UserBasicInfo user = learningAccessSupport.resolveEnrolledUser(courseId, ENTITY_NAME);
        return lessonNoteRepository.findAllByUserIdAndCourseId(user.getId(), courseId, pageable).map(this::toDto);
    }

    @Override
    @Transactional
    public void delete(Long courseId, Long lessonId) {
        UserBasicInfo user = learningAccessSupport.resolveEnrolledUserAndVerifyLesson(courseId, lessonId, ENTITY_NAME);
        lessonNoteRepository.findOneByUserIdAndCourseIdAndLessonId(user.getId(), courseId, lessonId)
            .ifPresent(lessonNoteRepository::delete);
    }

    private LessonNoteDTO toDto(LessonNote note) {
        return new LessonNoteDTO(note.getId(), note.getCourseId(), note.getLessonId(), note.getContent());
    }
}
