package com.codemy.gateway.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Các thuộc tính cấu hình riêng cho Gateway.
 * <p>
 * Các thuộc tính được cấu hình trong tệp {@code application.yml}.
 * Xem {@link io.github.jhipster.config.JHipsterProperties} để tham khảo ví dụ mẫu.
 */
@ConfigurationProperties(prefix = "application", ignoreUnknownFields = false)
public class ApplicationProperties {
}
