package com.codemy.course.client;

import com.codemy.course.config.CorrelationIdFilter;
import feign.RequestInterceptor;
import feign.RequestTemplate;
import org.slf4j.MDC;
import org.springframework.stereotype.Component;

/**
 * Truyền {@code X-Correlation-Id} từ SLF4J MDC sang các request Feign gửi đi.
 */
@Component
public class CorrelationIdFeignInterceptor implements RequestInterceptor {

    @Override
    public void apply(RequestTemplate template) {
        String correlationId = MDC.get(CorrelationIdFilter.MDC_KEY);
        if (correlationId != null && !correlationId.trim().isEmpty()) {
            template.header(CorrelationIdFilter.HEADER_NAME, correlationId);
        }
    }
}
