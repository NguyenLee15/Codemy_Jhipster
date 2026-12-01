package com.codemy.course.config.oauth2;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Các thuộc tính OAuth2 định nghĩa cấu hình cho microservice dựa trên OAuth2.
 */
@Getter
@Component
@ConfigurationProperties(prefix = "oauth2", ignoreUnknownFields = false)
public class OAuth2Properties {
    private final WebClientConfiguration webClientConfiguration = new WebClientConfiguration();

    private final SignatureVerification signatureVerification = new SignatureVerification();

    @Getter
    @Setter
    public static class WebClientConfiguration {
        private String clientId = "web_app";
        private String secret = "changeit";
        /**
         * Thời gian chờ hết phiên (giây) cho các phiên không chọn remember-me.
         * Sau số giây không hoạt động này, phiên sẽ bị chấm dứt.
         * Chỉ kiểm tra khi làm mới token, nên thời hạn access token dài
         * có thể làm trễ thời điểm hết phiên tương ứng.
         */
        private int sessionTimeoutInSeconds = 1800;
        /**
         * Định nghĩa domain cho cookie. Nếu được chỉ định, cookie sẽ gắn trên domain này.
         * Nếu không cấu hình, cookie sẽ gắn trên domain cấp cao nhất của request gửi lên,
         * ví dụ gửi request tới {@code app1.your-domain.com} thì cookie gắn trên
         * {@code .your-domain.com}, để cũng hợp lệ với {@code app2.your-domain.com}.
         */
        private String cookieDomain;
    }

    @Getter
    @Setter
    public static class SignatureVerification {
        /**
         * Tần suất làm mới tối đa cho public key (ms).
         * Không tải public key mới nhanh hơn ngưỡng này để tránh spam UAA
         * khi nhận nhiều token không hợp lệ.
         */
        private long publicKeyRefreshRateLimit = 10 * 1000L;
        /**
         * TTL tối đa của public key (ms).
         * Public key sẽ được tải lại từ UAA nếu quá thời gian này,
         * đảm bảo luôn nhận được key mới nhất khi UAA cập nhật.
         */
        private long ttl = 24 * 60 * 60 * 1000L;
        /**
         * Endpoint để lấy public key dùng xác thực chữ ký token.
         */
        private String publicKeyEndpointUri = "http://uaa/oauth/token_key";
    }
}
