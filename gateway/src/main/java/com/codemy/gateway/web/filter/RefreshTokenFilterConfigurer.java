package com.codemy.gateway.web.filter;

import com.codemy.gateway.security.oauth2.OAuth2AuthenticationService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.config.annotation.SecurityConfigurerAdapter;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.oauth2.provider.authentication.OAuth2AuthenticationProcessingFilter;
import org.springframework.security.oauth2.provider.token.TokenStore;
import org.springframework.security.web.DefaultSecurityFilterChain;

/**
 * Cấu hình {@link RefreshTokenFilter} để làm mới các access token sắp hết hạn.
 *
 * @see RefreshTokenFilter
 */
@RequiredArgsConstructor
@SuppressWarnings("deprecation")
public class RefreshTokenFilterConfigurer extends SecurityConfigurerAdapter<DefaultSecurityFilterChain, HttpSecurity> {
    /**
     * {@link RefreshTokenFilter} cần {@link OAuth2AuthenticationService} để làm mới cookie bằng refresh token.
     */
    private final OAuth2AuthenticationService authenticationService;
    private final TokenStore tokenStore;

    /**
     * Cài đặt {@link RefreshTokenFilter} như một servlet Filter.
     */
    @Override
    public void configure(HttpSecurity http) {
        RefreshTokenFilter customFilter = new RefreshTokenFilter(authenticationService, tokenStore);
        http.addFilterBefore(customFilter, OAuth2AuthenticationProcessingFilter.class);
    }
}
