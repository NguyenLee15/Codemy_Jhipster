package com.codemy.course.module.course.port.dto;

import com.codemy.course.module.course.domain.enumeration.LessonStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class LessonBasicInfo {
    private final Long id;
    private final Long sectionId;
    private final String title;
    private final String videoUrl;
    private final Integer durationSeconds;
    private final Integer orderIndex;
    private final Boolean freePreview;
    private final LessonStatus status;
}
