package com.codemy.course.module.learning.service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;
import java.io.Serializable;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LessonNoteDTO implements Serializable {
    private static final long serialVersionUID = 1L;

    private Long id;
    private Long courseId;
    private Long lessonId;

    @NotBlank
    @Size(max = 10000)
    private String content;
}
