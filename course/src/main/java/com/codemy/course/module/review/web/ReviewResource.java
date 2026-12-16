package com.codemy.course.module.review.web;

import com.codemy.course.module.review.service.dto.CreateReviewRequest;
import com.codemy.course.module.review.service.dto.ReviewDTO;
import com.codemy.course.module.review.usecase.CreateReviewUseCase;
import io.github.jhipster.web.util.PaginationUtil;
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
@RequestMapping("/api/courses/{courseId}/reviews")
@RequiredArgsConstructor
@Validated
public class ReviewResource {

    private final CreateReviewUseCase createReviewUseCase;

    @PutMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ReviewDTO> upsertReview(
        @PathVariable @Positive Long courseId,
        @Valid @RequestBody CreateReviewRequest request
    ) {
        return ResponseEntity.ok(createReviewUseCase.upsertReview(courseId, request));
    }

    @GetMapping
    public ResponseEntity<List<ReviewDTO>> getCourseReviews(@PathVariable @Positive Long courseId, Pageable pageable) {
        Page<ReviewDTO> page = createReviewUseCase.findByCourse(courseId, pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    @DeleteMapping("/my")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> deleteMyReview(@PathVariable @Positive Long courseId) {
        createReviewUseCase.deleteMyReview(courseId);
        return ResponseEntity.noContent().build();
    }
}
