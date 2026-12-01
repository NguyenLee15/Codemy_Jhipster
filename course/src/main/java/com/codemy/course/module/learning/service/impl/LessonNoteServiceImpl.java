package com.codemy.course.module.learning.service.impl;

import com.codemy.course.module.learning.domain.LessonNote;
import com.codemy.course.module.learning.repository.LessonNoteRepository;
import com.codemy.course.module.learning.service.LessonNoteService;
import com.codemy.course.module.learning.service.dto.LessonNoteDTO;
import com.codemy.course.module.shared.port.dto.UserBasicInfo;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class LessonNoteServiceImpl implements LessonNoteService {

    private static final String ENTITY_NAME = "lessonNote";

    private final LessonNoteRepository lessonNoteRepository;
    private final LearningAccessSupport learningAccessSupport;

    @Override
    @Transactional
    public LessonNoteDTO upsert(Long courseId, Long lessonId, String content) {
        UserBasicInfo user = learningAccessSupport.resolveEnrolledUserAndVerifyLesson(courseId, lessonId, ENTITY_NAME);

        LessonNote note = lessonNoteRepository.findOneByUserIdAndCourseIdAndLessonId(user.getId(), courseId, lessonId)
            .orElseGet(() -> {
                LessonNote created = new LessonNote();
                created.setUserId(user.getId());
                created.setCourseId(courseId);
                created.setLessonId(lessonId);
                return created;
            });
        note.setContent(content);
        try {
            return toDto(lessonNoteRepository.saveAndFlush(note));
        } catch (DataIntegrityViolationException ex) {
            LessonNote existing = lessonNoteRepository.findOneByUserIdAndCourseIdAndLessonId(user.getId(), courseId, lessonId)
                .orElseThrow(() -> ex);
            existing.setContent(content);
            return toDto(lessonNoteRepository.save(existing));
        }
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
