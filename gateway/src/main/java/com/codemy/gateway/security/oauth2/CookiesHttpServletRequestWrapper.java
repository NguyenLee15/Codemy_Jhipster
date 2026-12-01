package com.codemy.gateway.security.oauth2;

import javax.servlet.http.Cookie;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletRequestWrapper;

/**
 * Request wrapper dùng để chỉnh sửa các cookie trong request gốc.
 * Cần thiết để có thể cập nhật cookie của request trong quá trình làm mới token.
 * Việc làm mới token diễn ra trước khi xác thực bởi {@code OAuth2AuthenticationProcessingFilter},
 * nên phải đảm bảo các bước sau trong filter chain nhận được cookie mới thay vì cookie đã hết hạn/bị thiếu.
 */
class CookiesHttpServletRequestWrapper extends HttpServletRequestWrapper {
    /**
     * Các cookie mới của request. Dùng các cookie này thay cho cookie trong request được bọc.
     */
    private final Cookie[] cookies;

    public CookiesHttpServletRequestWrapper(HttpServletRequest request, Cookie[] cookies) {
        super(request);
        this.cookies = cookies;
    }

    /**
     * Trả về các cookie đã chỉnh sửa thay cho cookie gốc.
     * @return các cookie đã chỉnh sửa.
     */
    @Override
    public Cookie[] getCookies() {
        return cookies;
    }
}
