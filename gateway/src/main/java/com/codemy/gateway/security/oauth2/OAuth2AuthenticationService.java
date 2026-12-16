package com.codemy.gateway.security.oauth2;

import io.github.jhipster.security.PersistentTokenCache;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.oauth2.common.DefaultOAuth2AccessToken;
import org.springframework.security.oauth2.common.OAuth2AccessToken;
import org.springframework.web.client.HttpClientErrorException;

import javax.servlet.http.Cookie;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.util.Map;

/**
 * Quản lý các trường hợp xác thực OAuth2, cập nhật tương ứng các cookie chứa access token và refresh token.
 * <p>
 * Có thể xác thực người dùng, làm mới cookie token khi hết hạn và đăng xuất người dùng.
 */
@Slf4j
@SuppressWarnings("deprecation")
public class OAuth2AuthenticationService {

    /**
     * Số mili-giây lưu cache kết quả refresh token grant để không phải lặp lại khi có các yêu cầu song song.
     */
    private static final long REFRESH_TOKEN_VALIDITY_MILLIS = 10000L;

    /**
     * Dùng để liên hệ với OAuth2 token endpoint.
     */
    private final OAuth2TokenEndpointClient authorizationClient;

    /**
     * Hỗ trợ xử lý cookie.
     */
    private final OAuth2CookieHelper cookieHelper;

    /**
     * Lưu cache kết quả Refresh grant theo giá trị refresh token để có thể tái sử dụng.
     * Tránh gửi quá nhiều yêu cầu tới UAA khi có nhiều request đa luồng đến cùng lúc.
     */
    private final PersistentTokenCache<OAuth2Cookies> recentlyRefreshed;

    public OAuth2AuthenticationService(OAuth2TokenEndpointClient authorizationClient, OAuth2CookieHelper cookieHelper) {
        this.authorizationClient = authorizationClient;
        this.cookieHelper = cookieHelper;
        recentlyRefreshed = new PersistentTokenCache<>(REFRESH_TOKEN_VALIDITY_MILLIS);
    }

    /**
     * Xác thực người dùng bằng tên đăng nhập và mật khẩu.
     *
     * @param request  request gửi từ client.
     * @param response response trả về cho client.
     * @param params   tham số chứa username, password và rememberMe.
     * @return {@link OAuth2AccessToken} dưới dạng {@link ResponseEntity}. Trả về {@code OK (200)} nếu thành công.
     * Nếu UAA không thể xác thực người dùng, mã trạng thái do UAA trả về sẽ được trả lại.
     */
    public ResponseEntity<OAuth2AccessToken> authenticate(HttpServletRequest request, HttpServletResponse response,
                                                          Map<String, String> params) {
        try {
            String username = params != null ? params.get("username") : null;
            String password = params != null ? params.get("password") : null;
            if (username == null || username.trim().isEmpty() || password == null || password.isEmpty()) {
                throw new BadCredentialsException("Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu");
            }
            boolean rememberMe = Boolean.parseBoolean(params.get("rememberMe"));
            OAuth2AccessToken accessToken = authorizationClient.sendPasswordGrant(username.trim(), password);
            OAuth2Cookies cookies = new OAuth2Cookies();
            cookieHelper.createCookies(request, accessToken, rememberMe, cookies);
            cookies.addCookiesTo(response);
            if (log.isDebugEnabled()) {
                log.debug("successfully authenticated user {}", username.trim());
            }
            DefaultOAuth2AccessToken sanitizedToken = new DefaultOAuth2AccessToken(accessToken);
            sanitizedToken.setRefreshToken(null);
            return ResponseEntity.ok(sanitizedToken);
        } catch (HttpClientErrorException ex) {
            log.error("failed to get OAuth2 tokens from UAA", ex);
            throw new BadCredentialsException("Email hoặc mật khẩu không đúng");
        }
    }

    /**
     * Thử làm mới access token bằng refresh token được cung cấp qua cookie.
     * Lưu ý rằng trình duyệt thường gửi nhiều request song song, đồng nghĩa access token
     * sẽ hết hạn trên nhiều luồng cùng lúc. Ta không muốn gửi nhiều request tới UAA,
     * nên cần cache kết quả trong một khoảng thời gian và đồng bộ hóa các luồng để tránh gửi
     * nhiều request song song.
     *
     * @param request       request có thể chứa refresh token.
     * @param response      response thiết lập các cookie mới (nếu làm mới thành công).
     * @param refreshCookie cookie chứa refresh token. Không được null.
     * @return servlet request mới chứa các cookie đã cập nhật để chuyển tiếp xuống downstream.
     */
    public HttpServletRequest refreshToken(HttpServletRequest request, HttpServletResponse response, Cookie
        refreshCookie) {
        // Kiểm tra xem phiên không chọn remember-me đã hết hạn chưa
        if (cookieHelper.isSessionExpired(refreshCookie)) {
            log.info("session has expired due to inactivity");
            logout(request, response);       // Đăng xuất để xóa cookie trên trình duyệt
            return stripTokens(request);            // Không chuyển tiếp cookie xuống downstream
        }
        OAuth2Cookies cookies = getCachedCookies(refreshCookie.getValue());
        synchronized (cookies) {
            // Kiểm tra xem đã có kết quả từ luồng khác chưa
            if (cookies.getAccessTokenCookie() == null) {            // Chưa, đây là luồng đầu tiên!
                // Gửi refresh_token grant tới UAA để lấy các token mới
                String refreshCookieValue = OAuth2CookieHelper.getRefreshTokenValue(refreshCookie);
                OAuth2AccessToken accessToken = authorizationClient.sendRefreshGrant(refreshCookieValue);
                boolean rememberMe = OAuth2CookieHelper.isRememberMe(refreshCookie);
                cookieHelper.createCookies(request, accessToken, rememberMe, cookies);
                // Thêm cookie vào response để cập nhật trình duyệt
                cookies.addCookiesTo(response);
            } else {
                log.debug("reusing cached refresh_token grant");
            }
            // Thay thế cookie trong request gốc bằng cookie mới
            CookieCollection requestCookies = new CookieCollection(request.getCookies());
            requestCookies.add(cookies.getAccessTokenCookie());
            requestCookies.add(cookies.getRefreshTokenCookie());
            return new CookiesHttpServletRequestWrapper(request, requestCookies.toArray());
        }
    }

    /**
     * Lấy kết quả từ cache một cách an toàn luồng (thread-safe).
     *
     * @param refreshTokenValue refresh token cần lấy kết quả.
     * @return đối tượng lưu cookie làm mới cho token đó. Có thể rỗng nếu đây là luồng đầu tiên gửi request,
     * hoặc đã chứa kết quả nếu luồng khác đã xử lý grant trước đó.
     */
    private OAuth2Cookies getCachedCookies(String refreshTokenValue) {
        synchronized (recentlyRefreshed) {
            OAuth2Cookies ctx = recentlyRefreshed.get(refreshTokenValue);
            if (ctx == null) {
                ctx = new OAuth2Cookies();
                recentlyRefreshed.put(refreshTokenValue, ctx);
            }
            return ctx;
        }
    }

    /**
     * Đăng xuất người dùng bằng cách xóa toàn bộ cookie.
     *
     * @param httpServletRequest  request chứa các Cookie.
     * @param httpServletResponse response dùng để xóa cookie.
     */
    public void logout(HttpServletRequest httpServletRequest, HttpServletResponse httpServletResponse) {
        cookieHelper.clearCookies(httpServletRequest, httpServletResponse);
    }

    /**
     * Loại bỏ các cookie token để ngăn chúng được sử dụng tiếp ở các bước sau.
     * Ví dụ, OAuth2 client sẽ không kiểm tra chúng và chúng không được chuyển tiếp tới các service khác.
     *
     * @param httpServletRequest request đầu vào.
     * @return request thay thế đã bị loại bỏ các token.
     */
    public HttpServletRequest stripTokens(HttpServletRequest httpServletRequest) {
        Cookie[] cookies = cookieHelper.stripCookies(httpServletRequest.getCookies());
        return new CookiesHttpServletRequestWrapper(httpServletRequest, cookies);
    }
}
