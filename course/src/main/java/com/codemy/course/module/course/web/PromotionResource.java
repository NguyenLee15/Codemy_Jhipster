package com.codemy.course.module.course.web;

import com.codemy.course.module.course.domain.enumeration.PromotionStatus;
import com.codemy.course.module.course.service.CoursePromotionService;
import com.codemy.course.module.course.service.dto.CoursePromotionDTO;
import com.codemy.course.security.AuthoritiesConstants;
import io.github.jhipster.web.util.PaginationUtil;
import io.github.jhipster.web.util.ResponseUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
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
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import javax.validation.Valid;
import java.net.URI;
import java.net.URISyntaxException;
import java.util.List;

@RestController
@RequestMapping("/api/promotions")
@PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
@RequiredArgsConstructor
public class PromotionResource {

    private final CoursePromotionService coursePromotionService;

    @GetMapping
    public ResponseEntity<List<CoursePromotionDTO>> getAllPromotions(Pageable pageable) {
        Page<CoursePromotionDTO> page = coursePromotionService.findAll(pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    @GetMapping("/{id}")
    public ResponseEntity<CoursePromotionDTO> getPromotion(@PathVariable Long id) {
        return ResponseUtil.wrapOrNotFound(coursePromotionService.findOne(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<CoursePromotionDTO> updatePromotion(
        @PathVariable Long id,
        @Valid @RequestBody CoursePromotionDTO dto
    ) {
        return ResponseEntity.ok(coursePromotionService.update(id, dto));
    }

    @PostMapping
    public ResponseEntity<CoursePromotionDTO> createPromotion(@Valid @RequestBody CoursePromotionDTO dto)
        throws URISyntaxException {
        CoursePromotionDTO result = coursePromotionService.create(dto.getCourseId(), dto);
        return ResponseEntity.created(new URI("/api/promotions/" + result.getId())).body(result);
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<CoursePromotionDTO> cancelPromotion(@PathVariable Long id) {
        return ResponseEntity.ok(coursePromotionService.updateStatus(id, PromotionStatus.CANCELLED));
    }

    @PutMapping("/{id}/activate")
    public ResponseEntity<CoursePromotionDTO> activatePromotion(@PathVariable Long id) {
        return ResponseEntity.ok(coursePromotionService.updateStatus(id, PromotionStatus.ACTIVE));
    }

    @PutMapping("/{id}/pause")
    public ResponseEntity<CoursePromotionDTO> pausePromotion(@PathVariable Long id) {
        return ResponseEntity.ok(coursePromotionService.updateStatus(id, PromotionStatus.INACTIVE));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePromotion(@PathVariable Long id) {
        coursePromotionService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
