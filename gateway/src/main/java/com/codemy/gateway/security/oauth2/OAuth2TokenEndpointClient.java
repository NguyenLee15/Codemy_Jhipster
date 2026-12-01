package com.codemy.gateway.security.oauth2;

import org.springframework.security.oauth2.common.OAuth2AccessToken;

/**
 * Client giao tiếp với token endpoint của OAuth2 Authorization server.
 *
 * @see UaaTokenEndpointClient
 * @see OAuth2TokenEndpointClientAdapter
 */
@SuppressWarnings("deprecation")
public interface OAuth2TokenEndpointClient {
    /**
     * Gửi password grant đến token endpoint.
     *
     * @param username tên đăng nhập cần xác thực.
     * @param password mật khẩu của người dùng.
     * @return access token và refresh token kèm theo nhận được từ token endpoint.
     * @throws org.springframework.security.oauth2.common.exceptions.ClientAuthenticationException
     * nếu không thể liên hệ token endpoint.
     */
    OAuth2AccessToken sendPasswordGrant(String username, String password);

    /**
     * Gửi refresh_token grant đến token endpoint.
     *
     * @param refreshTokenValue refresh token dùng để lấy các token mới.
     * @return cặp access/refresh token mới.
     * @throws org.springframework.security.oauth2.common.exceptions.ClientAuthenticationException
     * nếu không thể liên hệ token endpoint.
     */
    OAuth2AccessToken sendRefreshGrant(String refreshTokenValue);
}
