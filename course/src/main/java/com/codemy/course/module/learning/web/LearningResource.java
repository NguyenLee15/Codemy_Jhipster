package com.codemy.course.module.learning.web;

import com.codemy.course.module.course.port.dto.LessonResourceBasicInfo;
import com.codemy.course.module.learning.service.LessonNoteService;
import com.codemy.course.module.learning.service.dto.CourseLearningDTO;
import com.codemy.course.module.learning.service.dto.LessonNoteDTO;
import com.codemy.course.module.learning.service.dto.LessonProgressDTO;
import com.codemy.course.module.learning.service.dto.UpdateLessonProgressRequest;
import com.codemy.course.module.learning.usecase.GetCourseLearningUseCase;
import com.codemy.course.module.learning.usecase.UpdateLessonProgressUseCase;
import io.github.jhipster.web.util.PaginationUtil;
import io.github.jhipster.web.util.ResponseUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import javax.validation.Valid;
import javax.validation.constraints.Positive;
import java.util.List;

@RestController
@RequestMapping("/api/learning")
@RequiredArgsConstructor
@Validated
@PreAuthorize("isAuthenticated()")
public class LearningResource {

    private final GetCourseLearningUseCase getCourseLearningUseCase;
    private final UpdateLessonProgressUseCase updateLessonProgressUseCase;
    private final LessonNoteService lessonNoteService;

    @GetMapping("/courses/{courseId}")
    public ResponseEntity<CourseLearningDTO> getCourseLearning(@PathVariable @Positive Long courseId) {
        return ResponseEntity.ok(getCourseLearningUseCase.execute(courseId));
    }

    @GetMapping("/courses/{courseId}/lessons/{lessonId}/resources")
    public ResponseEntity<List<LessonResourceBasicInfo>> getEnrolledLessonResources(
        @PathVariable @Positive Long courseId,
        @PathVariable @Positive Long lessonId
    ) {
        return ResponseEntity.ok(getCourseLearningUseCase.getLessonResources(courseId, lessonId));
    }

    @PutMapping("/courses/{courseId}/lessons/{lessonId}/progress")
    public ResponseEntity<LessonProgressDTO> updateProgress(
        @PathVariable @Positive Long courseId,
        @PathVariable @Positive Long lessonId,
        @Valid @RequestBody UpdateLessonProgressRequest request
    ) {
        return ResponseEntity.ok(updateLessonProgressUseCase.execute(courseId, lessonId, request));
    }

    @PutMapping("/courses/{courseId}/lessons/{lessonId}/note")
    public ResponseEntity<LessonNoteDTO> upsertNote(
        @PathVariable @Positive Long courseId,
        @PathVariable @Positive Long lessonId,
        @Valid @RequestBody LessonNoteDTO request
    ) {
        return ResponseEntity.ok(lessonNoteService.upsert(courseId, lessonId, request.getContent()));
    }

    @GetMapping("/courses/{courseId}/lessons/{lessonId}/note")
    public ResponseEntity<LessonNoteDTO> getNote(
        @PathVariable @Positive Long courseId,
        @PathVariable @Positive Long lessonId
    ) {
        return ResponseUtil.wrapOrNotFound(lessonNoteService.findOne(courseId, lessonId));
    }

    @GetMapping("/courses/{courseId}/notes")
    public ResponseEntity<List<LessonNoteDTO>> listNotes(@PathVariable @Positive Long courseId, Pageable pageable) {
        Page<LessonNoteDTO> page = lessonNoteService.findAllByCourse(courseId, pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    @DeleteMapping("/courses/{courseId}/lessons/{lessonId}/note")
    public ResponseEntity<Void> deleteNote(@PathVariable @Positive Long courseId, @PathVariable @Positive Long lessonId) {
        lessonNoteService.delete(courseId, lessonId);
        return ResponseEntity.noContent().build();
    }
}
