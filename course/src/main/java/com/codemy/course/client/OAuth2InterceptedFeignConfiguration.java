package com.codemy.course.client;

import feign.RequestInterceptor;
import io.github.jhipster.security.uaa.LoadBalancedResourceDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.cloud.security.oauth2.client.feign.OAuth2FeignRequestInterceptor;
import org.springframework.context.annotation.Bean;
import org.springframework.security.oauth2.client.DefaultOAuth2ClientContext;

/**
 * Cấu hình OAuth2 Feign interceptor riêng cho {@link AuthorizedFeignClient}.
 * Không gắn {@code @Configuration} để tránh áp dụng toàn cục cho mọi Feign client khác.
 */
// Giữ lại stack spring-security-oauth2 legacy của JHipster UAA.
@SuppressWarnings("deprecation")
@RequiredArgsConstructor
public class OAuth2InterceptedFeignConfiguration {

    private final LoadBalancedResourceDetails loadBalancedResourceDetails;

    /**
     * Khởi tạo {@link RequestInterceptor} tự động đính kèm OAuth2 access token cho Feign request.
     *
     * @return bean {@link RequestInterceptor}.
     */
    @Bean(name = "oauth2RequestInterceptor")
    public RequestInterceptor getOAuth2RequestInterceptor() {
        return new OAuth2FeignRequestInterceptor(new DefaultOAuth2ClientContext(), loadBalancedResourceDetails);
    }
}
