package com.codemy.course.client;

import com.codemy.course.config.CorrelationIdFilter;
import feign.RequestTemplate;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;

import static org.assertj.core.api.Assertions.assertThat;

class CorrelationIdFeignInterceptorTest {

    private final CorrelationIdFeignInterceptor interceptor = new CorrelationIdFeignInterceptor();

    @AfterEach
    void clearMdc() {
        MDC.clear();
    }

    @Test
    void should_attachHeader_when_correlationIdInMdc() {
        MDC.put(CorrelationIdFilter.MDC_KEY, "corr-123");
        RequestTemplate template = new RequestTemplate();

        interceptor.apply(template);

        assertThat(template.headers().get(CorrelationIdFilter.HEADER_NAME)).containsExactly("corr-123");
    }

    @Test
    void should_skipHeader_when_mdcEmpty() {
        RequestTemplate template = new RequestTemplate();

        interceptor.apply(template);

        assertThat(template.headers()).doesNotContainKey(CorrelationIdFilter.HEADER_NAME);
    }
}
