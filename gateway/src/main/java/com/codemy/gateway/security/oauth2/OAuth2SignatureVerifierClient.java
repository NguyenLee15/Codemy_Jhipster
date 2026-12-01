package com.codemy.gateway.security.oauth2;

import org.springframework.security.jwt.crypto.sign.SignatureVerifier;

/**
 * Trừu tượng hóa cách tạo {@link SignatureVerifier} để xác minh JWT token bằng public key.
 * Các lớp cài đặt sẽ liên hệ OAuth2 authorization server để lấy public key
 * và dùng nó tạo {@link SignatureVerifier} theo cách riêng của server.
 *
 * @see UaaSignatureVerifierClient
 */
@SuppressWarnings("deprecation")
public interface OAuth2SignatureVerifierClient {
    /**
     * Trả về {@link SignatureVerifier} dùng để xác minh JWT token.
     * Lấy public key từ Authorization server để tạo verifier này.
     *
     * @return verifier mới dùng để xác minh chữ ký JWT.
     * Sẽ trả về null nếu không thể liên hệ token endpoint.
     * @throws Exception nếu không thể tạo {@link SignatureVerifier} hoặc không thể liên hệ token endpoint.
     */
    SignatureVerifier getSignatureVerifier() throws Exception;
}
