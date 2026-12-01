package com.codemy.course.module.learning.service.dto;

import lombok.Data;

import javax.validation.constraints.Min;
import java.io.Serializable;

@Data
public class UpdateLessonProgressRequest implements Serializable {
    private static final long serialVersionUID = 1L;

    @Min(0)
    private Integer lastPositionSeconds;

    private Boolean completed;
}
