package com.codemy.gateway.web.filter;

import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.Bucket4j;
import io.github.bucket4j.Refill;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.servlet.FilterChain;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Giới hạn tần suất theo IP cho các endpoint xác thực và khôi phục tài khoản nhạy cảm.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class RateLimitingFilter extends OncePerRequestFilter {

    private static final int REQUESTS_PER_MINUTE = 20;
    private static final int MAX_TRACKED_KEYS = 10_000;

    private final Map<String, Bucket> buckets = Collections.synchronizedMap(
        new LinkedHashMap<String, Bucket>(256, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<String, Bucket> eldest) {
                return size() > MAX_TRACKED_KEYS;
            }
        }
    );

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if (!"POST".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        return resolveEndpointGroup(request.getRequestURI()) == null;
    }

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain filterChain
    ) throws ServletException, IOException {
        String endpointGroup = resolveEndpointGroup(request.getRequestURI());
        String key = resolveClientIp(request) + ":" + (endpointGroup != null ? endpointGroup : "other");
        Bucket bucket = buckets.computeIfAbsent(key, ignored -> newBucket());
        if (bucket.tryConsume(1)) {
            filterChain.doFilter(request, response);
            return;
        }
        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write("{\"title\":\"Too Many Requests\",\"detail\":\"Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.\"}");
    }

    private Bucket newBucket() {
        Bandwidth limit = Bandwidth.classic(
            REQUESTS_PER_MINUTE,
            Refill.greedy(REQUESTS_PER_MINUTE, Duration.ofMinutes(1))
        );
        return Bucket4j.builder().addLimit(limit).build();
    }

    private String resolveEndpointGroup(String uri) {
        if (uri == null) {
            return null;
        }
        if (uri.equals("/auth/login")) {
            return "login";
        }
        if (uri.equals("/services/uaa/api/register")) {
            return "register";
        }
        if (uri.equals("/services/uaa/api/account/reset-password/init")
            || uri.equals("/services/uaa/api/account/reset-password/finish")) {
            return "reset-password";
        }
        return null;
    }

    private String resolveClientIp(HttpServletRequest request) {
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }
}
