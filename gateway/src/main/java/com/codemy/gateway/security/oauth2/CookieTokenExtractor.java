package com.codemy.gateway.security.oauth2;

import org.springframework.security.oauth2.provider.authentication.BearerTokenExtractor;

import javax.servlet.http.Cookie;
import javax.servlet.http.HttpServletRequest;

/**
 * Trích xuất access token từ cookie.
 * Nếu không tìm thấy cookie, sẽ dự phòng bằng {@code BearerTokenExtractor} để trích xuất thông tin từ header Authorization.
 */
@SuppressWarnings("deprecation")
public class CookieTokenExtractor extends BearerTokenExtractor {
    /**
     * Trích xuất JWT access token từ request nếu có.
     * Nếu không có, sẽ dự phòng theo hành vi của {@link BearerTokenExtractor}.
     *
     * @param request request chứa các cookie.
     * @return JWT token trích xuất được; hoặc {@code null}.
     */
    @Override
    protected String extractToken(HttpServletRequest request) {
        String result;
        Cookie accessTokenCookie = OAuth2CookieHelper.getAccessTokenCookie(request);
        if (accessTokenCookie != null) {
            result = accessTokenCookie.getValue();
        } else {
            result = super.extractToken(request);
        }
        return result;
    }

}
