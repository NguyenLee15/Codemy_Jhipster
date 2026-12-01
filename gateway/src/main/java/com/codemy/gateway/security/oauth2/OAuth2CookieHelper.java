package com.codemy.gateway.security.oauth2;

import com.codemy.gateway.config.oauth2.OAuth2Properties;
import lombok.extern.slf4j.Slf4j;

import org.springframework.boot.json.JsonParser;
import org.springframework.boot.json.JsonParserFactory;
import org.springframework.security.jwt.Jwt;
import org.springframework.security.jwt.JwtHelper;
import org.springframework.security.oauth2.common.OAuth2AccessToken;
import org.springframework.security.oauth2.common.OAuth2RefreshToken;
import org.springframework.security.oauth2.common.exceptions.InvalidTokenException;
import org.springframework.security.oauth2.provider.token.AccessTokenConverter;
import org.springframework.util.StringUtils;

import javax.servlet.http.Cookie;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

import static org.apache.http.conn.util.InetAddressUtils.isIPv4Address;
import static org.apache.http.conn.util.InetAddressUtils.isIPv6Address;
import org.apache.http.conn.util.PublicSuffixMatcher;
import org.apache.http.conn.util.PublicSuffixMatcherLoader;

/**
 * Hỗ trợ xử lý cookie OAuth2.
 */
@Slf4j
@SuppressWarnings("deprecation")
public class OAuth2CookieHelper {
    /**
     * Tên cookie chứa access token.
     */
    public static final String ACCESS_TOKEN_COOKIE = OAuth2AccessToken.ACCESS_TOKEN;
    /**
     * Tên cookie chứa refresh token khi chọn remember me.
     */
    public static final String REFRESH_TOKEN_COOKIE = OAuth2AccessToken.REFRESH_TOKEN;
    /**
     * Tên cookie refresh token chỉ dùng cho phiên khi người dùng không chọn remember me.
     */
    public static final String SESSION_TOKEN_COOKIE = "session_token";
    /**
     * Danh sách tên các Cookie được thiết lập.
     */
    private static final List<String> COOKIE_NAMES = Arrays.asList(ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE,
        SESSION_TOKEN_COOKIE);
    /**
     * Số giây làm hết hạn cookie refresh token trước khi token bên trong hết hạn.
     * Đảm bảo không gặp race condition khi cookie vẫn còn nhưng token lại hết hạn trong lúc xử lý.
     */
    private static final long REFRESH_TOKEN_EXPIRATION_WINDOW_SECS = 3L;

    /**
     * Bộ khớp public suffix (để loại bỏ các subdomain riêng tư khỏi phạm vi cookie).
     */
    PublicSuffixMatcher suffixMatcher;

    private final OAuth2Properties oAuth2Properties;

    /**
     * Dùng để phân tích các JWT claim.
     */
    private final JsonParser jsonParser = JsonParserFactory.getJsonParser();

    public OAuth2CookieHelper(OAuth2Properties oAuth2Properties) {
        this.oAuth2Properties = oAuth2Properties;

        // Hoặc có thể luôn lấy danh sách mới nhất bằng cách truyền vào một URL
        this.suffixMatcher = PublicSuffixMatcherLoader.getDefault();
    }

    public static Cookie getAccessTokenCookie(HttpServletRequest request) {
        return getCookie(request, ACCESS_TOKEN_COOKIE);
    }

    public static Cookie getRefreshTokenCookie(HttpServletRequest request) {
        Cookie cookie = getCookie(request, REFRESH_TOKEN_COOKIE);
        if (cookie == null) {
            cookie = getCookie(request, SESSION_TOKEN_COOKIE);
        }
        return cookie;
    }


    /**
     * Lấy cookie theo tên từ servlet request tương ứng.
     *
     * @param request    request chứa cookie.
     * @param cookieName tên cookie (phân biệt hoa thường) cần lấy.
     * @return {@link Cookie} tìm được; hoặc {@code null} nếu không tìm thấy.
     */
    private static Cookie getCookie(HttpServletRequest request, String cookieName) {
        if (request.getCookies() != null) {
            for (Cookie cookie : request.getCookies()) {
                if (cookie.getName().equals(cookieName)) {
                    String value = cookie.getValue();
                    if (StringUtils.hasText(value)) {
                        return cookie;
                    }
                }
            }
        }
        return null;
    }

    /**
     * Tạo các cookie từ các giá trị được cung cấp.
     *
     * @param request     request đang xử lý.
     * @param accessToken access token và refresh token kèm theo cho các cookie.
     * @param rememberMe  người dùng có chọn "remember me" ban đầu hay không.
     * @param result      đối tượng sẽ nhận các cookie kết quả được thiết lập.
     */
    public void createCookies(HttpServletRequest request, OAuth2AccessToken accessToken, boolean rememberMe,
                              OAuth2Cookies result) {
        String domain = getCookieDomain(request);
        log.debug("creating cookies for domain {}", domain);
        Cookie accessTokenCookie = new Cookie(ACCESS_TOKEN_COOKIE, accessToken.getValue());
        setCookieProperties(accessTokenCookie, request.isSecure(), domain);
        log.debug("created access token cookie '{}'", accessTokenCookie.getName());

        OAuth2RefreshToken refreshToken = accessToken.getRefreshToken();
        Cookie refreshTokenCookie = createRefreshTokenCookie(refreshToken, rememberMe);
        setCookieProperties(refreshTokenCookie, request.isSecure(), domain);
        log.debug("created refresh token cookie '{}', age: {}", refreshTokenCookie.getName(), refreshTokenCookie
            .getMaxAge());

        result.setCookies(accessTokenCookie, refreshTokenCookie);
    }

    /**
     * Tạo cookie từ refresh token đã cho.
     * Cookie refresh token chứa refresh token được mã hóa base64 (một JWT token).
     * Nó cũng chứa dấu hiệu cho biết refresh token có dùng cho remember me hay không.
     * Nếu không, cookie sẽ có tiền tố là timestamp lúc tạo theo sau bởi dấu gạch đứng '|'.
     * Điều này giúp làm hết hạn session cookie bất kể thời hạn của token.
     */
    private Cookie createRefreshTokenCookie(OAuth2RefreshToken refreshToken, boolean rememberMe) {
        int maxAge = -1;
        String name = SESSION_TOKEN_COOKIE;
        String value = refreshToken.getValue();
        if (rememberMe) {
            name = REFRESH_TOKEN_COOKIE;
            // Lấy thời điểm hết hạn (tính bằng giây) từ claim "exp" của token
            Integer exp = getClaim(refreshToken.getValue(), AccessTokenConverter.EXP);
            if (exp != null) {
                int now = (int) (System.currentTimeMillis() / 1000L);
                maxAge = exp - now;
                log.debug("refresh token valid for another {} secs", maxAge);
                // Cho cookie hết hạn sớm hơn token một chút để tránh race condition
                maxAge -= (int) REFRESH_TOKEN_EXPIRATION_WINDOW_SECS;
            }
        }
        Cookie refreshTokenCookie = new Cookie(name, value);
        refreshTokenCookie.setMaxAge(maxAge);
        return refreshTokenCookie;
    }

    /**
     * Trả về true nếu cookie refresh token được thiết lập khi có chọn remember me.
     * Có thể nhận biết điều này qua tên của cookie.
     *
     * @param refreshTokenCookie cookie chứa refresh token.
     * @return true nếu cookie được thiết lập lâu dài (tức là cho "remember me").
     */
    public static boolean isRememberMe(Cookie refreshTokenCookie) {
        return refreshTokenCookie.getName().equals(REFRESH_TOKEN_COOKIE);
    }

    /**
     * Trích xuất refresh token từ cookie refresh token.
     * Do có mã hóa thêm thông tin bổ sung vào cookie, cần gọi phương thức này để lấy
     * JWT bên trong.
     *
     * @param refreshCookie cookie lưu trữ giá trị.
     * @return refresh JWT lấy từ cookie.
     */
    public static String getRefreshTokenValue(Cookie refreshCookie) {
        String value = refreshCookie.getValue();
        int i = value.indexOf('|');
        if (i > 0) {
            return value.substring(i + 1);
        }
        return value;
    }

    /**
     * Kiểm tra phiên của refresh token đã hết hạn chưa.
     * Chỉ có ý nghĩa với cookie không lưu lâu dài, tức là khi không chọn remember me.
     * Mục đích là đăng xuất người dùng sau một khoảng thời gian không hoạt động.
     * Không thể dùng thời hạn của refresh token vì thời hạn đó cũng dùng cho remember me.
     *
     * @param refreshCookie cookie refresh token cần kiểm tra.
     * @return true nếu phiên đã hết hạn.
     */
    public boolean isSessionExpired(Cookie refreshCookie) {
        if (isRememberMe(refreshCookie)) {       // Không hết hạn phiên đối với "remember me"
            return false;
        }
        // Đọc thời lượng phiên không remember-me tính bằng giây
        int validity = oAuth2Properties.getWebClientConfiguration().getSessionTimeoutInSeconds();
        if (validity < 0) {           // Không cấu hình hết hạn phiên
            return false;
        }
        Integer iat = getClaim(refreshCookie.getValue(), "iat");
        if (iat == null) {           // Thiếu timestamp tạo token (giây), phiên không hết hạn
            return false;
        }
        int now = (int) (System.currentTimeMillis() / 1000L);
        int sessionDuration = now - iat;
        log.debug("session duration {} secs, will timeout at {}", sessionDuration, validity);
        return sessionDuration > validity;            // Phiên đã hết hạn
    }

    /**
     * Lấy claim tương ứng từ token đã cho.
     *
     * @param refreshToken JWT token cần kiểm tra.
     * @param claimName    tên claim cần lấy.
     * @return claim mong muốn.
     * @throws InvalidTokenException nếu không tìm thấy claim trong token hoặc sai kiểu dữ liệu.
     */
    @SuppressWarnings("unchecked")
    private <T> T getClaim(String refreshToken, String claimName) {
        try {
            Jwt jwt = JwtHelper.decode(refreshToken);
            String claims = jwt.getClaims();
            Map<String, Object> claimsMap = jsonParser.parseMap(claims);
            Object claimValue = claimsMap.get(claimName);
            if (claimValue == null) {
                return null;
            }
            if (!(claimValue instanceof Number)) {
                throw new InvalidTokenException("claim is not of expected type: " + claimName);
            }
            return (T) Integer.valueOf(((Number) claimValue).intValue());
        } catch (IllegalArgumentException ex) {
            throw new InvalidTokenException("Invalid JWT token", ex);
        }
    }

    /**
     * Thiết lập thuộc tính cookie cho access token và refresh token.
     *
     * @param cookie   cookie cần chỉnh sửa.
     * @param isSecure yêu cầu có đến từ kết nối bảo mật (HTTPS) hay không.
     * @param domain   domain mà cookie có hiệu lực. Nếu {@code null}, sẽ dùng giá trị mặc định.
     */
    private void setCookieProperties(Cookie cookie, boolean isSecure, String domain) {
        cookie.setHttpOnly(true);
        cookie.setPath("/");
        cookie.setSecure(isSecure);       // Nếu request đến qua HTTPS thì bật tùy chọn secure cho cookie
        if (domain != null) {
            cookie.setDomain(domain);
        }
    }

    /**
     * Đăng xuất người dùng bằng cách xóa toàn bộ cookie.
     *
     * @param httpServletRequest  request chứa các Cookie.
     * @param httpServletResponse response dùng để xóa cookie.
     */
    public void clearCookies(HttpServletRequest httpServletRequest, HttpServletResponse httpServletResponse) {
        String domain = getCookieDomain(httpServletRequest);
        for (String cookieName : COOKIE_NAMES) {
            clearCookie(httpServletRequest, httpServletResponse, domain, cookieName);
        }
    }

    private void clearCookie(HttpServletRequest httpServletRequest, HttpServletResponse httpServletResponse,
                             String domain, String cookieName) {
        Cookie cookie = new Cookie(cookieName, "");
        setCookieProperties(cookie, httpServletRequest.isSecure(), domain);
        cookie.setMaxAge(0);
        httpServletResponse.addCookie(cookie);
        log.debug("clearing cookie {}", cookie.getName());
    }

    /**
     * Trả về top-level domain của server từ request. Dùng để giới hạn Cookie
     * ở top domain thay vì toàn bộ tên miền đầy đủ.
     * <p>
     * Nhiều khi các gateway riêng lẻ cùng domain có subdomain riêng nhưng việc xác thực
     * cần hoạt động xuyên suốt mọi subdomain của top-level domain.
     * <p>
     * Ví dụ, khi gửi request tới {@code app1.domain.com},
     * phương thức trả về {@code .domain.com}.
     *
     * @param request HTTP request nhận được từ client.
     * @return top-level domain để thiết lập cookie.
     * Trả về {@code null} nếu domain không thuộc public suffix (.com, .co.uk), ví dụ với localhost.
     */
    private String getCookieDomain(HttpServletRequest request) {
        String domain = oAuth2Properties.getWebClientConfiguration().getCookieDomain();
        if (domain != null) {
            return domain;
        }
        // Nếu không được định nghĩa tường minh, dùng top-level domain
        domain = request.getServerName().toLowerCase();
        // Bỏ tiền tố www. ở đầu
        if (domain.startsWith("www.")) {
            domain = domain.substring(4);
        }
        // Nếu không phải địa chỉ IP
        if (!isIPv4Address(domain) && !isIPv6Address(domain)) {
            // Bỏ các subdomain riêng tư, chỉ giữ lại public TLD
            String suffix = suffixMatcher.getDomainRoot(domain);
            if (suffix != null && !suffix.equals(domain)) {
                // Giữ lại dấu chấm ở đầu
                return "." + suffix;
            }
        }
        // Không có top-level domain, giữ nguyên domain mặc định
        return null;
    }

    /**
     * Loại bỏ các cookie token khỏi mảng.
     *
     * @param cookies mảng cookie đầu vào.
     * @return mảng cookie mới không còn chứa các token.
     */
    Cookie[] stripCookies(Cookie[] cookies) {
        CookieCollection cc = new CookieCollection(cookies);
        if (cc.removeAll(COOKIE_NAMES)) {
            return cc.toArray();
        }
        return cookies;
    }
}
