package com.codemy.uaa.web.rest;

import com.codemy.uaa.service.AuditEventService;

import io.github.jhipster.web.util.PaginationUtil;
import io.github.jhipster.web.util.ResponseUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.actuate.audit.AuditEvent;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

/**
 * REST controller để truy vấn các {@link AuditEvent}.
 */
@RequiredArgsConstructor
@RestController
@RequestMapping("/management/audits")
public class AuditResource {

    private final AuditEventService auditEventService;

    /**
     * {@code GET /audits} : lấy một trang gồm các {@link AuditEvent}.
     *
     * @param pageable thông tin phân trang.
     * @return {@link ResponseEntity} với trạng thái {@code 200 (OK)} và danh sách {@link AuditEvent} trong body.
     */
    @GetMapping
    public ResponseEntity<List<AuditEvent>> getAll(Pageable pageable) {
        Page<AuditEvent> page = auditEventService.findAll(pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return new ResponseEntity<>(page.getContent(), headers, HttpStatus.OK);
    }

    /**
     * {@code GET  /audits} : lấy một trang gồm các {@link AuditEvent} trong khoảng {@code fromDate} đến {@code toDate}.
     *
     * @param fromDate thời điểm bắt đầu khoảng thời gian của {@link AuditEvent} cần lấy.
     * @param toDate thời điểm kết thúc khoảng thời gian của {@link AuditEvent} cần lấy.
     * @param pageable thông tin phân trang.
     * @return {@link ResponseEntity} với trạng thái {@code 200 (OK)} và danh sách {@link AuditEvent} trong body.
     */
    @GetMapping(params = {"fromDate", "toDate"})
    public ResponseEntity<List<AuditEvent>> getByDates(
        @RequestParam(value = "fromDate") LocalDate fromDate,
        @RequestParam(value = "toDate") LocalDate toDate,
        Pageable pageable) {

        Instant from = fromDate.atStartOfDay(ZoneId.systemDefault()).toInstant();
        Instant to = toDate.atStartOfDay(ZoneId.systemDefault()).plusDays(1).toInstant();

        Page<AuditEvent> page = auditEventService.findByDates(from, to, pageable);
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return new ResponseEntity<>(page.getContent(), headers, HttpStatus.OK);
    }

    /**
     * {@code GET  /audits/:id} : lấy một {@link AuditEvent} theo id.
     *
     * @param id id của thực thể cần lấy.
     * @return {@link ResponseEntity} với trạng thái {@code 200 (OK)} và {@link AuditEvent} trong body, hoặc trạng thái {@code 404 (Not Found)}.
     */
    @GetMapping("/{id:.+}")
    public ResponseEntity<AuditEvent> get(@PathVariable Long id) {
        return ResponseUtil.wrapOrNotFound(auditEventService.find(id));
    }
}
