package com.codemy.course.module.learning.service;

import com.codemy.course.module.learning.service.dto.LessonNoteDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Optional;

public interface LessonNoteService {

    LessonNoteDTO upsert(Long courseId, Long lessonId, String content);

    Optional<LessonNoteDTO> findOne(Long courseId, Long lessonId);

    Page<LessonNoteDTO> findAllByCourse(Long courseId, Pageable pageable);

    void delete(Long courseId, Long lessonId);
}
