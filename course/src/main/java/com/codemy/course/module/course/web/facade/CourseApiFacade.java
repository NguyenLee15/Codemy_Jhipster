package com.codemy.course.module.course.web.facade;

import com.codemy.course.module.course.domain.enumeration.CourseLevel;
import com.codemy.course.module.course.service.CourseService;
import com.codemy.course.module.course.service.dto.CourseDTO;
import com.codemy.course.module.course.usecase.CreateCourseUseCase;
import com.codemy.course.module.course.usecase.PublishCourseUseCase;
import com.codemy.course.web.rest.errors.BadRequestAlertException;
import io.github.jhipster.web.util.PaginationUtil;
import io.github.jhipster.web.util.ResponseUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.List;

@Component
@RequiredArgsConstructor
public class CourseApiFacade {

    private static final String ENTITY_NAME = "course";

    private final CourseService courseService;
    private final CreateCourseUseCase createCourseUseCase;
    private final PublishCourseUseCase publishCourseUseCase;

    public ResponseEntity<CourseDTO> create(CourseDTO dto) throws URISyntaxException {
        if (dto.getId() != null) {
            throw new BadRequestAlertException("A new course cannot already have an ID", ENTITY_NAME, "idexists");
        }
        CourseDTO result = createCourseUseCase.execute(dto);
        return ResponseEntity.created(new URI("/api/courses/" + result.getId())).body(result);
    }

    public ResponseEntity<CourseDTO> publish(Long id) {
        return ResponseEntity.ok(publishCourseUseCase.execute(id));
    }

    public ResponseEntity<List<CourseDTO>> listPublished(Pageable pageable) {
        return listPublished(null, null, null, null, null, pageable);
    }

    public ResponseEntity<List<CourseDTO>> listPublished(
        String keyword,
        Long categoryId,
        String categorySlug,
        CourseLevel level,
        Boolean free,
        Pageable pageable
    ) {
        Page<CourseDTO> page = courseService.findPublished(keyword, categoryId, categorySlug, level, free, pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    public ResponseEntity<List<CourseDTO>> listAll(Pageable pageable) {
        Page<CourseDTO> page = courseService.findAll(pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    public ResponseEntity<CourseDTO> update(Long id, CourseDTO dto) {
        if (dto.getId() != null && !dto.getId().equals(id)) {
            throw new BadRequestAlertException("Invalid course id", ENTITY_NAME, "idinvalid");
        }
        dto.setId(id);
        return ResponseEntity.ok(courseService.save(dto));
    }

    public ResponseEntity<Void> delete(Long id) {
        courseService.delete(id);
        return ResponseEntity.noContent().build();
    }

    public ResponseEntity<CourseDTO> getOne(Long id) {
        return ResponseUtil.wrapOrNotFound(courseService.findOne(id));
    }

    public ResponseEntity<CourseDTO> getOneBySlug(String slug) {
        return ResponseUtil.wrapOrNotFound(courseService.findOneBySlug(slug));
    }
}
