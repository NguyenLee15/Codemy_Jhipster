package com.codemy.course.module.course.service.dto;

import com.codemy.course.module.course.domain.enumeration.LessonStatus;
import lombok.Data;

import javax.validation.constraints.Min;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;
import java.io.Serializable;

@Data
public class LessonDTO implements Serializable {
    private Long id;

    private Long sectionId;

    @NotBlank
    @Size(max = 200)
    private String title;

    private String description;

    @Size(max = 2048)
    private String videoUrl;

    @NotNull
    @Min(0)
    private Integer durationSeconds = 0;

    @NotNull
    @Min(1)
    private Integer orderIndex = 1;

    @NotNull
    private Boolean freePreview = false;

    private LessonStatus status = LessonStatus.DRAFT;

    private Long version;
}
