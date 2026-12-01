package com.codemy.course.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Các thuộc tính cấu hình riêng cho dịch vụ Course.
 * <p>
 * Thuộc tính được cấu hình trong tệp {@code application.yml}.
 * Xem {@link io.github.jhipster.config.JHipsterProperties} để tham khảo ví dụ.
 */
@Getter
@ConfigurationProperties(prefix = "application", ignoreUnknownFields = false)
public class ApplicationProperties {

    private final Payment payment = new Payment();

    @Getter
    @Setter
    public static class Payment {
        private String webhookSecret = "";
        private final PayOS payos = new PayOS();

        @Getter
        @Setter
        public static class PayOS {
            private String clientId = "";
            private String apiKey = "";
            private String checksumKey = "";
            private String returnUrl = "http://localhost:3000/orders";
            private String cancelUrl = "http://localhost:3000/orders";
        }
    }
}
