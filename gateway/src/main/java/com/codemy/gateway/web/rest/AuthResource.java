package com.codemy.gateway.web.rest;

import com.codemy.gateway.security.oauth2.OAuth2AuthenticationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.common.OAuth2AccessToken;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.util.Map;

/**
 * Endpoint xác thực cho web client.
 * Dùng để xác thực người dùng bằng OAuth2 access token hoặc đăng xuất.
 *
 * @author markus.oellinger
 */
@Slf4j
@RequiredArgsConstructor
@RestController
@RequestMapping("/auth")
@SuppressWarnings("deprecation")
public class AuthResource {

    private final OAuth2AuthenticationService authenticationService;

    /**
     * Xác thực người dùng và thiết lập cookie access token và refresh token.
     *
     * @param request  {@link HttpServletRequest} chứa các header gửi từ client.
     * @param response {@link HttpServletResponse} nhận các cookie được thiết lập khi xác thực thành công.
     * @param params   tham số đăng nhập (username, password, rememberMe).
     * @return access token của người dùng đã xác thực. Trả về mã lỗi nếu xác thực thất bại.
     */
    @RequestMapping(value = "/login", method = RequestMethod.POST, consumes = MediaType
        .APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<OAuth2AccessToken> authenticate(HttpServletRequest request, HttpServletResponse response, @RequestBody
        Map<String, String> params) {
        return authenticationService.authenticate(request, response, params);
    }

    /**
     * Đăng xuất người dùng hiện tại và xóa các cookie.
     *
     * @param request  {@link HttpServletRequest} chứa các header gửi từ client.
     * @param response {@link HttpServletResponse} dùng để xóa các cookie xác thực.
     * @return response entity rỗng.
     */
    @RequestMapping(value = "/logout", method = RequestMethod.POST)
    public ResponseEntity<?> logout(HttpServletRequest request, HttpServletResponse response) {
        org.springframework.security.core.Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        log.info("logging out user {}", auth != null ? auth.getName() : "anonymous");
        authenticationService.logout(request, response);
        return ResponseEntity.noContent().build();
    }
}
