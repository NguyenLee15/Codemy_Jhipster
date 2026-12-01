package com.codemy.uaa.security;

import org.springframework.security.oauth2.common.DefaultOAuth2AccessToken;
import org.springframework.security.oauth2.common.OAuth2AccessToken;
import org.springframework.security.oauth2.provider.OAuth2Authentication;
import org.springframework.security.oauth2.provider.token.TokenEnhancer;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Thêm claim chuẩn "iat" vào token để biết thời điểm token được tạo.
 * Thông tin này cần cho timeout phiên do không hoạt động (bỏ qua khi dùng "remember-me").
 */
// Giữ lại stack spring-security-oauth2 legacy của JHipster UAA.
@SuppressWarnings("deprecation")
@Component
public class IatTokenEnhancer implements TokenEnhancer {

    @Override
    public OAuth2AccessToken enhance(OAuth2AccessToken accessToken, OAuth2Authentication authentication) {
        if (accessToken instanceof DefaultOAuth2AccessToken) {
            addClaims((DefaultOAuth2AccessToken) accessToken);
        }
        return accessToken;
    }

    private void addClaims(DefaultOAuth2AccessToken token) {
        Map<String, Object> existingInfo = token.getAdditionalInformation();
        Map<String, Object> additionalInformation = existingInfo == null
            ? new LinkedHashMap<>()
            : new LinkedHashMap<>(existingInfo);
        // Thêm claim "iat" với thời gian hiện tại tính bằng giây
        // Được dùng để kiểm tra timeout phiên không hoạt động
        additionalInformation.put("iat", Instant.now().getEpochSecond());
        token.setAdditionalInformation(additionalInformation);
    }
}
