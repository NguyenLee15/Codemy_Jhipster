package com.codemy.course.module.learning.web;

import com.codemy.course.module.learning.service.dto.EnrollmentDTO;
import com.codemy.course.module.learning.usecase.EnrollCourseUseCase;
import com.codemy.course.security.AuthoritiesConstants;
import io.github.jhipster.web.util.PaginationUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import javax.validation.constraints.Positive;
import java.util.List;

@RestController
@RequestMapping("/api/enrollments")
@RequiredArgsConstructor
@Validated
@PreAuthorize("isAuthenticated()")
public class EnrollmentResource {

    private final EnrollCourseUseCase enrollCourseUseCase;

    @PostMapping("/courses/{courseId}")
    public ResponseEntity<EnrollmentDTO> enroll(@PathVariable @Positive Long courseId) {
        return ResponseEntity.ok(enrollCourseUseCase.enrollCurrentUser(courseId));
    }

    @GetMapping("/my")
    public ResponseEntity<List<EnrollmentDTO>> getMyEnrollments(Pageable pageable) {
        Page<EnrollmentDTO> page = enrollCourseUseCase.findMyEnrollments(pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    @GetMapping
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<List<EnrollmentDTO>> getAllEnrollments(Pageable pageable) {
        Page<EnrollmentDTO> page = enrollCourseUseCase.findAllEnrollments(pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    @PostMapping("/admin")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<EnrollmentDTO> enrollUserByAdmin(
        @RequestParam @Positive Long userId,
        @RequestParam @Positive Long courseId
    ) {
        return ResponseEntity.ok(enrollCourseUseCase.enrollUserByAdmin(userId, courseId));
    }

    @PutMapping("/{id}/revoke")
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<EnrollmentDTO> revokeEnrollment(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(enrollCourseUseCase.revokeEnrollment(id));
    }
}
