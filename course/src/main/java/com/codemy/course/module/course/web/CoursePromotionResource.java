package com.codemy.course.module.course.web;

import com.codemy.course.module.course.service.CoursePromotionService;
import com.codemy.course.module.course.service.dto.CoursePromotionDTO;
import com.codemy.course.security.AuthoritiesConstants;
import io.github.jhipster.web.util.PaginationUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import javax.validation.Valid;
import java.net.URI;
import java.net.URISyntaxException;
import java.util.List;

@RestController
@RequestMapping("/api/courses/{courseId}/promotions")
@RequiredArgsConstructor
public class CoursePromotionResource {

    private final CoursePromotionService coursePromotionService;

    @PostMapping
    @PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
    public ResponseEntity<CoursePromotionDTO> createPromotion(
        @PathVariable Long courseId,
        @Valid @RequestBody CoursePromotionDTO dto
    ) throws URISyntaxException {
        CoursePromotionDTO result = coursePromotionService.create(courseId, dto);
        return ResponseEntity.created(new URI("/api/courses/" + courseId + "/promotions/" + result.getId())).body(result);
    }

    @GetMapping
    public ResponseEntity<List<CoursePromotionDTO>> getPromotions(@PathVariable Long courseId, Pageable pageable) {
        Page<CoursePromotionDTO> page = coursePromotionService.findByCourse(courseId, pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }
}
