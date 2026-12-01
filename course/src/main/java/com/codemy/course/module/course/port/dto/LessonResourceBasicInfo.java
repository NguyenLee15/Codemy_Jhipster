package com.codemy.course.module.course.port.dto;

import com.codemy.course.module.course.domain.enumeration.ResourceType;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.Instant;

@Getter
@AllArgsConstructor
public class LessonResourceBasicInfo {

    private final Long id;
    private final Long lessonId;
    private final String title;
    private final String resourceUrl;
    private final ResourceType resourceType;
    private final Instant createdAt;
}
