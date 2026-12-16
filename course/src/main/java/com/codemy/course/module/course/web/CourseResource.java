package com.codemy.course.module.course.web;

import com.codemy.course.module.course.service.dto.CourseDTO;
import com.codemy.course.module.course.web.facade.CourseApiFacade;
import com.codemy.course.security.AuthoritiesConstants;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.validation.Valid;
import java.net.URISyntaxException;
import java.util.List;

@RestController
@RequestMapping("/api/courses")
@RequiredArgsConstructor
public class CourseResource {

    private final CourseApiFacade courseApiFacade;

    @PostMapping
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<CourseDTO> createCourse(@Valid @RequestBody CourseDTO dto) throws URISyntaxException {
        return courseApiFacade.create(dto);
    }

    @GetMapping
    public ResponseEntity<List<CourseDTO>> getPublishedCourses(Pageable pageable) {
        return courseApiFacade.listPublished(pageable);
    }

    @GetMapping("/admin")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<List<CourseDTO>> getAllCoursesForAdmin(Pageable pageable) {
        return courseApiFacade.listAll(pageable);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<CourseDTO> updateCourse(@PathVariable Long id, @Valid @RequestBody CourseDTO dto) {
        return courseApiFacade.update(id, dto);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<Void> deleteCourse(@PathVariable Long id) {
        return courseApiFacade.delete(id);
    }

    @GetMapping("/slug/{slug}")
    public ResponseEntity<CourseDTO> getCourseBySlug(@PathVariable String slug) {
        return courseApiFacade.getOneBySlug(slug);
    }

    @GetMapping("/{id}")
    public ResponseEntity<CourseDTO> getCourse(@PathVariable Long id) {
        return courseApiFacade.getOne(id);
    }

    @PostMapping("/{id}/publish")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<CourseDTO> publishCourse(@PathVariable Long id) {
        return courseApiFacade.publish(id);
    }
}
