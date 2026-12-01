package com.codemy.gateway.security.oauth2;

import lombok.Getter;

import javax.servlet.http.Cookie;
import javax.servlet.http.HttpServletResponse;

/**
 * Lưu giữ các cookie của access token và refresh token.
 */
@Getter
class OAuth2Cookies {
    private Cookie accessTokenCookie;
    private Cookie refreshTokenCookie;

    public void setCookies(Cookie accessTokenCookie, Cookie refreshTokenCookie) {
        this.accessTokenCookie = accessTokenCookie;
        this.refreshTokenCookie = refreshTokenCookie;
    }

    /**
     * Thêm access token và refresh token dưới dạng cookie vào response sau khi xác thực thành công.
     *
     * @param response response cần thêm cookie vào.
     */
    void addCookiesTo(HttpServletResponse response) {
        response.addCookie(getAccessTokenCookie());
        response.addCookie(getRefreshTokenCookie());
    }
}
