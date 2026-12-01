package com.codemy.course.module.course.port.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.List;

@Getter
@AllArgsConstructor
public class SectionBasicInfo {
    private final Long id;
    private final String title;
    private final Integer orderIndex;
    private final List<LessonBasicInfo> lessons;
}
