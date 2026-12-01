package com.codemy.uaa.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Các thuộc tính cấu hình cho bảo mật OAuth2 dựa trên UAA.
 */
@Getter
@Component
@ConfigurationProperties(prefix = "uaa", ignoreUnknownFields = false)
public class UaaProperties {
    private final KeyStore keyStore = new KeyStore();

    private final WebClientConfiguration webClientConfiguration = new WebClientConfiguration();

    /**
     * Cấu hình keystore để ký và xác thực JWT token.
     */
    @Getter
    @Setter
    public static class KeyStore {
        // Tên tệp keystore trong classpath
        private String name = "config/tls/keystore.p12";
        // Mật khẩu dùng để truy cập khóa
        private String password = "password";
        // Tên alias cần lấy
        private String alias = "selfsigned";
    }

    /**
     * Cấu hình OAuth2 client mặc định cho ứng dụng web.
     */
    @Getter
    @Setter
    public static class WebClientConfiguration {
        // Thời hạn của access token ngắn hạn tính bằng giây (tối thiểu: 60), không nên đặt quá dài
        private int accessTokenValidityInSeconds = 5 * 60;
        // Thời hạn của refresh token tính bằng giây (xác định thời lượng "remember me")
        private int refreshTokenValidityInSecondsForRememberMe = 7 * 24 * 60 * 60;
        private String clientId = "web_app";
        private String secret = "changeit";
    }
}
