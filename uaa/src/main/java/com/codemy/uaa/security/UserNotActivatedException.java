package com.codemy.uaa.security;

import org.springframework.security.core.AuthenticationException;

/**
 * Ngoại lệ được ném ra khi người dùng chưa kích hoạt cố gắng xác thực.
 */
public class UserNotActivatedException extends AuthenticationException {

    private static final long serialVersionUID = 1L;

    public UserNotActivatedException(String message) {
        super(message);
    }
}
