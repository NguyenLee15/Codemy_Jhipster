package com.codemy.uaa.repository;

import com.codemy.uaa.config.Constants;
import com.codemy.uaa.config.audit.AuditEventConverter;
import com.codemy.uaa.domain.PersistentAuditEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.boot.actuate.audit.AuditEvent;
import org.springframework.boot.actuate.audit.AuditEventRepository;
import org.springframework.security.oauth2.provider.authentication.OAuth2AuthenticationDetails;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import javax.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Triển khai {@link AuditEventRepository} của Spring Boot.
 */
@Slf4j
@RequiredArgsConstructor
@Repository
public class CustomAuditEventRepository implements AuditEventRepository {

    private static final String AUTHORIZATION_FAILURE = "AUTHORIZATION_FAILURE";
    private static final String AUTHENTICATION_SUCCESS = "AUTHENTICATION_SUCCESS";
    private static final Set<String> TECHNICAL_CLIENTS =
        Set.of("web_app", "internal");

    /**
     * Phải khớp với cấu hình trong migration Liquibase.
     */
    protected static final int EVENT_DATA_COLUMN_MAX_LENGTH = 255;

    private final PersistenceAuditEventRepository persistenceAuditEventRepository;

    private final AuditEventConverter auditEventConverter;

    @Override
    public List<AuditEvent> find(String principal, Instant after, String type) {
        Iterable<PersistentAuditEvent> persistentAuditEvents =
            persistenceAuditEventRepository.findByPrincipalAndAuditEventDateAfterAndAuditEventType(principal, after, type);
        return auditEventConverter.convertToAuditEvent(persistentAuditEvents);
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void add(AuditEvent event) {
        if (!AUTHORIZATION_FAILURE.equals(event.getType()) &&
            !Constants.ANONYMOUS_USER.equals(event.getPrincipal())) {

            // Tránh spam log mỗi lần Resource Server xác thực lại Bearer JWT hoặc OAuth2 client nội bộ (web_app, internal)
            if (AUTHENTICATION_SUCCESS.equals(event.getType())
                && (TECHNICAL_CLIENTS.contains(event.getPrincipal()) || isStatelessBearerRequest(event))) {
                return;
            }

            PersistentAuditEvent persistentAuditEvent = new PersistentAuditEvent();
            persistentAuditEvent.setPrincipal(event.getPrincipal());
            persistentAuditEvent.setAuditEventType(event.getType());
            persistentAuditEvent.setAuditEventDate(event.getTimestamp());
            Map<String, String> eventData = auditEventConverter.convertDataToStrings(event.getData());
            persistentAuditEvent.setData(truncate(eventData));
            persistenceAuditEventRepository.save(persistentAuditEvent);
        }
    }

    // Giữ lại kiểm tra OAuth2AuthenticationDetails do UAA vẫn dùng spring-security-oauth2 legacy.
    @SuppressWarnings("deprecation")
    private boolean isStatelessBearerRequest(AuditEvent event) {
        if (event.getData() != null && event.getData().get("details") instanceof OAuth2AuthenticationDetails) {
            return true;
        }
        RequestAttributes attrs = RequestContextHolder.getRequestAttributes();
        if (attrs instanceof ServletRequestAttributes) {
            HttpServletRequest request = ((ServletRequestAttributes) attrs).getRequest();
            String authHeader = request.getHeader("Authorization");
            return authHeader != null && authHeader.regionMatches(true, 0, "Bearer ", 0, 7);
        }
        return false;
    }

    /**
     * Cắt ngắn dữ liệu sự kiện có thể vượt quá độ dài cột.
     */
    private Map<String, String> truncate(Map<String, String> data) {
        Map<String, String> results = new HashMap<>();

        if (data != null) {
            for (Map.Entry<String, String> entry : data.entrySet()) {
                String value = entry.getValue();
                if (value != null) {
                    int length = value.length();
                    if (length > EVENT_DATA_COLUMN_MAX_LENGTH) {
                        value = value.substring(0, EVENT_DATA_COLUMN_MAX_LENGTH);
                        log.warn("Event data for {} too long ({}) has been truncated to {}. Consider increasing column width.",
                                 entry.getKey(), length, EVENT_DATA_COLUMN_MAX_LENGTH);
                    }
                }
                results.put(entry.getKey(), value);
            }
        }
        return results;
    }
}
