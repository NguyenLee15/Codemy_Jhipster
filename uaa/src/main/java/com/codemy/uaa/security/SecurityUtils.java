package com.codemy.uaa.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Optional;
import java.util.stream.Stream;

/**
 * Lớp tiện ích cho Spring Security.
 */
public final class SecurityUtils {

    private SecurityUtils() {
    }

    /**
     * Lấy tên đăng nhập của người dùng hiện tại.
     *
     * @return tên đăng nhập của người dùng hiện tại.
     */
    public static Optional<String> getCurrentUserLogin() {
        SecurityContext securityContext = SecurityContextHolder.getContext();
        return Optional.ofNullable(extractPrincipal(securityContext.getAuthentication()));
    }

    private static String extractPrincipal(Authentication authentication) {
        if (authentication == null) {
            return null;
        } else if (authentication.getPrincipal() instanceof UserDetails) {
            UserDetails springSecurityUser = (UserDetails) authentication.getPrincipal();
            return springSecurityUser.getUsername();
        } else if (authentication.getPrincipal() instanceof String) {
            return (String) authentication.getPrincipal();
        }
        return null;
    }

    /**
     * Kiểm tra xem người dùng đã được xác thực hay chưa.
     *
     * @return true nếu người dùng đã xác thực, ngược lại false.
     */
    public static boolean isAuthenticated() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null &&
            getAuthorities(authentication).noneMatch(AuthoritiesConstants.ANONYMOUS::equals);
    }

    /**
     * Kiểm tra xem người dùng hiện tại có quyền hạn (vai trò bảo mật) cụ thể hay không.
     * <p>
     * Tên phương thức này bắt nguồn từ {@code isUserInRole()} trong Servlet API.
     *
     * @param authority quyền hạn cần kiểm tra.
     * @return true nếu người dùng hiện tại có quyền hạn đó, ngược lại false.
     */
    public static boolean isCurrentUserInRole(String authority) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authority != null && authentication != null &&
            getAuthorities(authentication).anyMatch(authority::equals);
    }

    private static Stream<String> getAuthorities(Authentication authentication) {
        return authentication.getAuthorities().stream()
            .map(GrantedAuthority::getAuthority);
    }

}
