package com.codemy.course.config;

import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;

/**
 * Cấu hình {@link RestTemplate} mặc định với timeout an toàn khi gọi HTTP ra bên ngoài.
 */
@Configuration
public class RestTemplateConfiguration {

    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(5);
    private static final Duration READ_TIMEOUT = Duration.ofSeconds(10);

    /**
     * Khởi tạo bean {@link RestTemplate} với connect timeout 5s và read timeout 10s.
     *
     * @param builder {@link RestTemplateBuilder} do Spring Boot cung cấp.
     * @return bean {@link RestTemplate} đã cấu hình timeout.
     */
    @Bean
    public RestTemplate restTemplate(RestTemplateBuilder builder) {
        return builder
            .setConnectTimeout(CONNECT_TIMEOUT)
            .setReadTimeout(READ_TIMEOUT)
            .build();
    }
}
