package com.codemy.course.module.learning.domain;

import com.codemy.course.domain.AbstractAuditingEntity;
import lombok.Getter;
import lombok.Setter;

import javax.persistence.*;
import javax.validation.constraints.NotNull;

@Getter
@Setter
@Entity
@Table(
    name = "lesson_notes",
    uniqueConstraints = @UniqueConstraint(name = "uk_lesson_note_user_lesson", columnNames = {"user_id", "lesson_id"})
)
public class LessonNote extends AbstractAuditingEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @Column(name = "user_id", nullable = false)
    private Long userId;

    @NotNull
    @Column(name = "course_id", nullable = false)
    private Long courseId;

    @NotNull
    @Column(name = "lesson_id", nullable = false)
    private Long lessonId;

    @NotNull
    @Lob
    @Column(name = "content", nullable = false)
    private String content;

    @Version
    @Column(name = "version", nullable = false)
    private Long version = 0L;

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof LessonNote)) {
            return false;
        }
        return id != null && id.equals(((LessonNote) o).id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}
