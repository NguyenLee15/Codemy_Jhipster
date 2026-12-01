package com.codemy.course.module.learning.service.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.io.Serializable;
import java.time.Instant;

@Getter
@AllArgsConstructor
public class LessonProgressDTO implements Serializable {
    private final Long id;
    private final Long courseId;
    private final Long lessonId;
    private final Boolean completed;
    private final Integer lastPositionSeconds;
    private final Instant completedAt;
}
