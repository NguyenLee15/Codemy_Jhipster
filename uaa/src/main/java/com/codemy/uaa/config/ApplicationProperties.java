package com.codemy.uaa.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Các thuộc tính cấu hình riêng cho Uaa.
 * <p>
 * Các thuộc tính được cấu hình trong tệp {@code application.yml}.
 * Xem {@link io.github.jhipster.config.JHipsterProperties} để tham khảo ví dụ mẫu.
 */
@Getter
@ConfigurationProperties(prefix = "application", ignoreUnknownFields = false)
public class ApplicationProperties {

    private final Cache cache = new Cache();

    @Getter
    @Setter
    public static class Cache {
        private String provider = "ehcache";
    }
}
