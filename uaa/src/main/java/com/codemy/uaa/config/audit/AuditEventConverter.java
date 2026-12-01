package com.codemy.uaa.config.audit;

import com.codemy.uaa.domain.PersistentAuditEvent;

import org.springframework.boot.actuate.audit.AuditEvent;
import org.springframework.security.oauth2.provider.authentication.OAuth2AuthenticationDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetails;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import javax.servlet.http.HttpServletRequest;
import java.util.*;

@Component
public class AuditEventConverter {

    /**
     * Chuyển đổi danh sách {@link PersistentAuditEvent} sang danh sách {@link AuditEvent}.
     *
     * @param persistentAuditEvents danh sách cần chuyển đổi.
     * @return danh sách đã chuyển đổi.
     */
    public List<AuditEvent> convertToAuditEvent(Iterable<PersistentAuditEvent> persistentAuditEvents) {
        if (persistentAuditEvents == null) {
            return Collections.emptyList();
        }
        List<AuditEvent> auditEvents = new ArrayList<>();
        for (PersistentAuditEvent persistentAuditEvent : persistentAuditEvents) {
            if (persistentAuditEvent != null) {
                auditEvents.add(convertToAuditEvent(persistentAuditEvent));
            }
        }
        return auditEvents;
    }

    /**
     * Chuyển đổi một {@link PersistentAuditEvent} sang {@link AuditEvent}.
     *
     * @param persistentAuditEvent sự kiện cần chuyển đổi.
     * @return sự kiện đã chuyển đổi.
     */
    public AuditEvent convertToAuditEvent(PersistentAuditEvent persistentAuditEvent) {
        if (persistentAuditEvent == null) {
            return null;
        }
        return new AuditEvent(persistentAuditEvent.getAuditEventDate(), persistentAuditEvent.getPrincipal(),
            persistentAuditEvent.getAuditEventType(), convertDataToObjects(persistentAuditEvent.getData()));
    }

    /**
     * Chuyển đổi nội bộ. Cần thiết để hỗ trợ interface {@code AuditEventRepository} của Spring Boot actuator.
     *
     * @param data dữ liệu cần chuyển đổi.
     * @return map gồm {@link String}, {@link Object}.
     */
    public Map<String, Object> convertDataToObjects(Map<String, String> data) {
        Map<String, Object> results = new HashMap<>();

        if (data != null) {
            results.putAll(data);
        }
        return results;
    }

    /**
     * Chuyển đổi nội bộ. Phương thức này cho phép lưu thêm dữ liệu bổ sung.
     * Mặc định, đối tượng sẽ được lưu dưới dạng chuỗi.
     *
     * @param data dữ liệu cần chuyển đổi.
     * @return map gồm {@link String}, {@link String}.
     */
    // Giữ lại xử lý OAuth2AuthenticationDetails do UAA vẫn dùng spring-security-oauth2 legacy.
    @SuppressWarnings("deprecation")
    public Map<String, String> convertDataToStrings(Map<String, Object> data) {
        Map<String, String> results = new HashMap<>();

        if (data != null) {
            for (Map.Entry<String, Object> entry : data.entrySet()) {
                // Trích xuất dữ liệu sẽ được lưu.
                if (entry.getValue() instanceof WebAuthenticationDetails) {
                    WebAuthenticationDetails authenticationDetails = (WebAuthenticationDetails) entry.getValue();
                    if (StringUtils.hasText(authenticationDetails.getRemoteAddress())) {
                        results.put("remoteAddress", authenticationDetails.getRemoteAddress());
                    }
                    results.put("sessionId", authenticationDetails.getSessionId());
                } else if (entry.getValue() instanceof OAuth2AuthenticationDetails) {
                    OAuth2AuthenticationDetails oauthDetails = (OAuth2AuthenticationDetails) entry.getValue();
                    if (StringUtils.hasText(oauthDetails.getRemoteAddress())) {
                        results.put("remoteAddress", oauthDetails.getRemoteAddress());
                    }
                    if (StringUtils.hasText(oauthDetails.getTokenType())) {
                        results.put("tokenType", oauthDetails.getTokenType());
                    }
                } else {
                    results.put(entry.getKey(), Objects.toString(entry.getValue(), null));
                }
            }
        }
        // Bổ sung địa chỉ IP từ request hiện tại nếu chưa có remoteAddress (ví dụ luồng /oauth/token)
        if (!StringUtils.hasText(results.get("remoteAddress"))) {
            String ip = resolveClientIp();
            if (StringUtils.hasText(ip)) {
                results.put("remoteAddress", ip);
            }
        }
        return results;
    }

    private String resolveClientIp() {
        RequestAttributes attrs = RequestContextHolder.getRequestAttributes();
        if (!(attrs instanceof ServletRequestAttributes)) {
            return null;
        }
        HttpServletRequest request = ((ServletRequestAttributes) attrs).getRequest();
        return request.getRemoteAddr();
    }
}
