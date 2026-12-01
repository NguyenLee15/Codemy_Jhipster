package com.codemy.course.module.learning.service.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.io.Serializable;
import java.util.List;

@Getter
@AllArgsConstructor
public class CourseLearningDTO implements Serializable {
    private final Long courseId;
    private final String courseTitle;
    private final int totalLessons;
    private final int completedLessons;
    private final List<SectionProgressItem> sections;

    @Getter
    @AllArgsConstructor
    public static class SectionProgressItem implements Serializable {
        private final Long id;
        private final String title;
        private final Integer orderIndex;
        private final List<LessonProgressItem> lessons;
    }

    @Getter
    @AllArgsConstructor
    public static class LessonProgressItem implements Serializable {
        private final Long id;
        private final String title;
        private final String videoUrl;
        private final Integer durationSeconds;
        private final Integer orderIndex;
        private final boolean completed;
        private final int lastPositionSeconds;
    }
}
