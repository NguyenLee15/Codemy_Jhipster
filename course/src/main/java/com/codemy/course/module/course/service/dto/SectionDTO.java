package com.codemy.course.module.course.service.dto;

import lombok.Data;

import javax.validation.constraints.Min;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;
import java.io.Serializable;

@Data
public class SectionDTO implements Serializable {
    private Long id;

    private Long courseId;

    @NotBlank
    @Size(max = 200)
    private String title;

    @NotNull
    @Min(1)
    private Integer orderIndex = 1;

    private Long version;
}
