package com.codemy.gateway.config.oauth2;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Các thuộc tính OAuth2 định nghĩa cấu hình cho các microservice sử dụng OAuth2.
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
         * Lưu thời gian chờ phiên (tính bằng giây) cho các phiên không chọn remember-me.
         * Sau số giây không hoạt động này, phiên sẽ bị chấm dứt.
         * Chỉ được kiểm tra khi làm mới token, nên access token có thời hạn dài có thể
         * làm trễ thời điểm hết phiên tương ứng.
         */
        private int sessionTimeoutInSeconds = 1800;
        /**
         * Định nghĩa domain cho cookie. Nếu được chỉ định, cookie sẽ được thiết lập trên domain này.
         * Nếu không cấu hình, cookie sẽ được thiết lập trên top-level domain của yêu cầu gửi đến,
         * ví dụ nếu bạn gửi yêu cầu đến {@code app1.your-domain.com}, cookie sẽ được thiết lập trên
         * {@code .your-domain.com}, nhờ đó cũng hợp lệ cho {@code app2.your-domain.com}.
         */
        private String cookieDomain;
    }

    @Getter
    @Setter
    public static class SignatureVerification {
        /**
         * Tần suất làm mới tối đa cho public key tính bằng ms.
         * Không lấy public key mới nhanh hơn ngưỡng này để tránh spam UAA khi nhận
         * nhiều token không hợp lệ.
         */
        private long publicKeyRefreshRateLimit = 10 * 1000L;
        /**
         * Thời gian sống (TTL) tối đa cho public key tính bằng ms.
         * Public key sẽ được lấy lại từ UAA nếu cũ hơn ngưỡng này.
         * Nhờ vậy luôn đảm bảo có key mới nhất trong trường hợp key được cập nhật tại UAA.
         */
        private long ttl = 24 * 60 * 60 * 1000L;
        /**
         * Endpoint để lấy public key dùng xác minh chữ ký token.
         */
        private String publicKeyEndpointUri = "http://uaa/oauth/token_key";
    }
}
