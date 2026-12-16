package com.codemy.course.module.course.web;

import com.codemy.course.module.course.service.CurriculumService;
import com.codemy.course.module.course.service.LessonResourceService;
import com.codemy.course.module.course.service.dto.LessonDTO;
import com.codemy.course.module.course.service.dto.LessonResourceDTO;
import com.codemy.course.module.course.service.dto.SectionDTO;
import com.codemy.course.security.AuthoritiesConstants;
import io.github.jhipster.web.util.PaginationUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import javax.validation.Valid;
import javax.validation.constraints.NotEmpty;
import java.net.URI;
import java.net.URISyntaxException;
import java.util.List;

@Validated
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CurriculumResource {

    private final CurriculumService curriculumService;
    private final LessonResourceService lessonResourceService;

    @PostMapping("/courses/{courseId}/sections")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<SectionDTO> createSection(
        @PathVariable Long courseId,
        @Valid @RequestBody SectionDTO dto
    ) throws URISyntaxException {
        SectionDTO result = curriculumService.createSection(courseId, dto);
        return ResponseEntity.created(new URI("/api/courses/" + courseId + "/sections/" + result.getId())).body(result);
    }

    @GetMapping("/courses/{courseId}/sections")
    public ResponseEntity<List<SectionDTO>> getSections(@PathVariable Long courseId, Pageable pageable) {
        Page<SectionDTO> page = curriculumService.findSections(courseId, pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    @PutMapping("/sections/{id}")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<SectionDTO> updateSection(
        @PathVariable Long id,
        @Valid @RequestBody SectionDTO dto
    ) {
        return ResponseEntity.ok(curriculumService.updateSection(id, dto));
    }

    @DeleteMapping("/sections/{id}")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<Void> deleteSection(@PathVariable Long id) {
        curriculumService.deleteSection(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/courses/{courseId}/sections/reorder")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<Void> reorderSections(
        @PathVariable Long courseId,
        @NotEmpty @RequestBody List<Long> orderedIds
    ) {
        curriculumService.reorderSections(courseId, orderedIds);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/sections/{sectionId}/lessons")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<LessonDTO> createLesson(
        @PathVariable Long sectionId,
        @Valid @RequestBody LessonDTO dto
    ) throws URISyntaxException {
        LessonDTO result = curriculumService.createLesson(sectionId, dto);
        return ResponseEntity.created(new URI("/api/sections/" + sectionId + "/lessons/" + result.getId())).body(result);
    }

    @GetMapping("/sections/{sectionId}/lessons")
    public ResponseEntity<List<LessonDTO>> getLessons(@PathVariable Long sectionId, Pageable pageable) {
        Page<LessonDTO> page = curriculumService.findLessons(sectionId, pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    @PutMapping("/lessons/{id}")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<LessonDTO> updateLesson(
        @PathVariable Long id,
        @Valid @RequestBody LessonDTO dto
    ) {
        return ResponseEntity.ok(curriculumService.updateLesson(id, dto));
    }

    @DeleteMapping("/lessons/{id}")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<Void> deleteLesson(@PathVariable Long id) {
        curriculumService.deleteLesson(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/sections/{sectionId}/lessons/reorder")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<Void> reorderLessons(
        @PathVariable Long sectionId,
        @NotEmpty @RequestBody List<Long> orderedIds
    ) {
        curriculumService.reorderLessons(sectionId, orderedIds);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/lessons/{lessonId}/resources")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<LessonResourceDTO> createLessonResource(
        @PathVariable Long lessonId,
        @Valid @RequestBody LessonResourceDTO dto
    ) throws URISyntaxException {
        LessonResourceDTO result = lessonResourceService.create(lessonId, dto);
        return ResponseEntity.created(new URI("/api/lessons/" + lessonId + "/resources/" + result.getId())).body(result);
    }

    @GetMapping("/lessons/{lessonId}/resources")
    public ResponseEntity<List<LessonResourceDTO>> getLessonResources(@PathVariable Long lessonId, Pageable pageable) {
        Page<LessonResourceDTO> page = lessonResourceService.findByLesson(lessonId, pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    @PutMapping("/lesson-resources/{id}")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<LessonResourceDTO> updateLessonResource(
        @PathVariable Long id,
        @Valid @RequestBody LessonResourceDTO dto
    ) {
        return ResponseEntity.ok(lessonResourceService.update(id, dto));
    }

    @DeleteMapping("/lesson-resources/{id}")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<Void> deleteLessonResource(@PathVariable Long id) {
        lessonResourceService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
