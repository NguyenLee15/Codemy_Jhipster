package com.codemy.course.module.course.service.dto;

import com.codemy.course.module.course.domain.enumeration.ResourceType;
import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;
import java.io.Serializable;
import java.time.Instant;

@Data
public class LessonResourceDTO implements Serializable {
    private Long id;
    private Long lessonId;

    @NotBlank
    @Size(max = 200)
    private String title;

    @NotBlank
    @Size(max = 2048)
    private String resourceUrl;

    @NotNull
    private ResourceType resourceType;

    private Instant createdAt;
}
