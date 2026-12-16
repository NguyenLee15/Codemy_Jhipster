package com.codemy.course.module.learning.repository;

import com.codemy.course.module.learning.domain.LessonProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LessonProgressRepository extends JpaRepository<LessonProgress, Long> {

    Optional<LessonProgress> findOneByUserIdAndLessonId(Long userId, Long lessonId);

    List<LessonProgress> findAllByUserIdAndCourseId(Long userId, Long courseId);

    List<LessonProgress> findAllByUserIdAndCourseIdIn(Long userId, List<Long> courseIds);
}
