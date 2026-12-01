package com.codemy.course.module.learning.repository;

import com.codemy.course.module.learning.domain.LessonNote;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface LessonNoteRepository extends JpaRepository<LessonNote, Long> {

    Optional<LessonNote> findOneByUserIdAndLessonId(Long userId, Long lessonId);

    Optional<LessonNote> findOneByUserIdAndCourseIdAndLessonId(Long userId, Long courseId, Long lessonId);

    Page<LessonNote> findAllByUserIdAndCourseId(Long userId, Long courseId, Pageable pageable);
}
