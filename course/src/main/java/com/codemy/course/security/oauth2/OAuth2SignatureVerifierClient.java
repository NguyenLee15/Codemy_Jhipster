package com.codemy.course.security.oauth2;

import org.springframework.security.jwt.crypto.sign.SignatureVerifier;

/**
 * Trừu tượng hóa cách tạo {@link SignatureVerifier} để xác thực JWT token bằng public key.
 * Các lớp triển khai sẽ liên hệ OAuth2 authorization server để lấy public key
 * và dựng {@link SignatureVerifier} theo cách riêng của từng server.
 *
 * @see UaaSignatureVerifierClient
 */
// Giữ lại stack spring-security-oauth2 / spring-security-jwt legacy của JHipster UAA.
@SuppressWarnings("deprecation")
public interface OAuth2SignatureVerifierClient {
    /**
     * Trả về {@link SignatureVerifier} dùng để xác thực JWT token.
     * Lấy public key từ Authorization server để khởi tạo bộ xác thực này.
     *
     * @return bộ xác thực mới dùng kiểm tra chữ ký JWT.
     * Trả về null nếu không thể liên hệ token endpoint.
     * @throws Exception nếu không thể tạo {@link SignatureVerifier} hoặc không liên hệ được token endpoint.
     */
    SignatureVerifier getSignatureVerifier() throws Exception;
}
