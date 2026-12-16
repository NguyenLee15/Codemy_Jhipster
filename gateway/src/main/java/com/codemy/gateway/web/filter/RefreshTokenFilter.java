package com.codemy.gateway.web.filter;

import com.codemy.gateway.security.oauth2.OAuth2AuthenticationService;
import com.codemy.gateway.security.oauth2.OAuth2CookieHelper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.oauth2.common.OAuth2AccessToken;
import org.springframework.security.oauth2.common.exceptions.ClientAuthenticationException;
import org.springframework.security.oauth2.common.exceptions.InvalidTokenException;
import org.springframework.security.oauth2.common.exceptions.UnauthorizedClientException;
import org.springframework.security.oauth2.provider.token.TokenStore;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.filter.GenericFilterBean;

import javax.servlet.FilterChain;
import javax.servlet.ServletException;
import javax.servlet.ServletRequest;
import javax.servlet.ServletResponse;
import javax.servlet.http.Cookie;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;

/**
 * Lọc các request đến và làm mới access token trước khi hết hạn.
 */
@Slf4j
@RequiredArgsConstructor
@SuppressWarnings("deprecation")
public class RefreshTokenFilter extends GenericFilterBean {
    /**
     * Số giây trước khi hết hạn để bắt đầu làm mới access token nhằm tránh race condition khi chuyển tiếp
     * request xuống downstream. Nếu không, access token có thể vẫn hợp lệ khi kiểm tra tại đây nhưng lại
     * hết hạn ngay sau đó khi chuyển tiếp tới microservice khác.
     */
    private static final int REFRESH_WINDOW_SECS = 30;

    /**
     * {@link OAuth2AuthenticationService} đảm nhận công việc xử lý chính. Lớp này chỉ là một filter đơn giản.
     */
    private final OAuth2AuthenticationService authenticationService;
    private final TokenStore tokenStore;

    /**
     * Kiểm tra cookie access token và làm mới nếu không tồn tại, đã hết hạn hoặc sắp hết hạn.
     */
    @Override
    public void doFilter(ServletRequest servletRequest, ServletResponse servletResponse, FilterChain filterChain)
        throws IOException, ServletException {
        HttpServletRequest httpServletRequest = (HttpServletRequest) servletRequest;
        HttpServletResponse httpServletResponse = (HttpServletResponse) servletResponse;
        try {
            httpServletRequest = refreshTokensIfExpiring(httpServletRequest, httpServletResponse);
        } catch (ClientAuthenticationException | RestClientException ex) {
            log.warn("Security/upstream exception: could not refresh tokens", ex);
            httpServletRequest = authenticationService.stripTokens(httpServletRequest);
        }
        filterChain.doFilter(httpServletRequest, servletResponse);
    }

    /**
     * Làm mới access token và refresh token nếu chúng sắp hết hạn.
     *
     * @param httpServletRequest  servlet request chứa các cookie hiện tại. Nếu không có refresh cookie
     *                            thì không thể làm mới.
     * @param httpServletResponse servlet response nhận các header set-cookie mới nếu cần làm mới.
     * @return request mới để dùng cho downstream chứa các cookie mới nếu đã được làm mới.
     * @throws InvalidTokenException nếu không thể làm mới các token.
     */
    public HttpServletRequest refreshTokensIfExpiring(HttpServletRequest httpServletRequest, HttpServletResponse
        httpServletResponse) {
        HttpServletRequest newHttpServletRequest = httpServletRequest;
        // Lấy access token từ cookie
        Cookie accessTokenCookie = OAuth2CookieHelper.getAccessTokenCookie(httpServletRequest);
        if (mustRefreshToken(accessTokenCookie)) {        // Chưa có access token, đã hết hạn hoặc sắp hết hạn
            // Lấy refresh token cookie và yêu cầu token mới nếu có
            Cookie refreshCookie = OAuth2CookieHelper.getRefreshTokenCookie(httpServletRequest);
            if (refreshCookie != null) {
                try {
                    newHttpServletRequest = authenticationService.refreshToken(httpServletRequest, httpServletResponse, refreshCookie);
                } catch (HttpClientErrorException ex) {
                    throw new UnauthorizedClientException("could not refresh OAuth2 token", ex);
                }
            } else if (accessTokenCookie != null) {
                log.warn("access token found, but no refresh token, stripping them all");
                OAuth2AccessToken token = tokenStore.readAccessToken(accessTokenCookie.getValue());
                if (token.isExpired() || token.getExpiresIn() < REFRESH_WINDOW_SECS) {
                    throw new InvalidTokenException("access token has expired or expires within " + REFRESH_WINDOW_SECS + " seconds, but there's no refresh token");
                }
            }
        }
        return newHttpServletRequest;
    }

    /**
     * Kiểm tra có cần làm mới access token hay không.
     * Cần làm mới nếu chưa có access token, đã hết hạn hoặc sắp hết hạn.
     *
     * @param accessTokenCookie access token hiện tại.
     * @return true nếu cần làm mới; ngược lại trả về false.
     */
    private boolean mustRefreshToken(Cookie accessTokenCookie) {
        if (accessTokenCookie == null) {
            return true;
        }
        OAuth2AccessToken token = tokenStore.readAccessToken(accessTokenCookie.getValue());
        // Kiểm tra token đã hết hạn hoặc sắp hết hạn chưa
        return token.isExpired() || token.getExpiresIn() < REFRESH_WINDOW_SECS;// Access token vẫn còn hạn
    }
}
