package com.codemy.course.config.oauth2;

import com.codemy.course.security.oauth2.OAuth2SignatureVerifierClient;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.jwt.crypto.sign.SignatureVerifier;
import org.springframework.security.oauth2.common.exceptions.InvalidTokenException;
import org.springframework.security.oauth2.provider.OAuth2Authentication;
import org.springframework.security.oauth2.provider.token.store.JwtAccessTokenConverter;

import java.util.Map;

/**
 * {@link JwtAccessTokenConverter} cải tiến hỗ trợ tải lười (lazy fetch) public key xác thực chữ ký.
 */
// Giữ lại stack spring-security-oauth2 legacy của JHipster UAA.
@SuppressWarnings("deprecation")
@Slf4j
public class OAuth2JwtAccessTokenConverter extends JwtAccessTokenConverter {

    private final OAuth2Properties oAuth2Properties;
    private final OAuth2SignatureVerifierClient signatureVerifierClient;
    /**
     * Thời điểm lấy public key gần nhất.
     */
    private volatile long lastKeyFetchTimestamp;

    public OAuth2JwtAccessTokenConverter(OAuth2Properties oAuth2Properties, OAuth2SignatureVerifierClient signatureVerifierClient) {
        this.oAuth2Properties = oAuth2Properties;
        this.signatureVerifierClient = signatureVerifierClient;
        tryCreateSignatureVerifier();
    }

    /**
     * Thử giải mã token bằng public key hiện tại.
     * Nếu thất bại, gọi OAuth2 server để lấy public key mới rồi thử lại.
     * Có thể key chưa được tải lần đầu hoặc đã bị thay đổi.
     *
     * @param token JWT token cần giải mã.
     * @return các claim sau khi giải mã.
     * @throws InvalidTokenException nếu không thể giải mã token.
     */
    @Override
    protected Map<String, Object> decode(String token) {
        try {
            // Kiểm tra public key và SignatureVerifier đã hết hạn chưa
            long ttl = oAuth2Properties.getSignatureVerification().getTtl();
            if (ttl > 0 && System.currentTimeMillis() - lastKeyFetchTimestamp > ttl) {
                throw new InvalidTokenException("public key expired");
            }
            return super.decode(token);
        } catch (InvalidTokenException ex) {
            if (tryCreateSignatureVerifier()) {
                return super.decode(token);
            }
            throw ex;
        }
    }

    /**
     * Lấy public key mới từ AuthorizationServer.
     *
     * @return true nếu lấy thành công; false nếu thất bại.
     */
    private synchronized boolean tryCreateSignatureVerifier() {
        long t = System.currentTimeMillis();
        if (t - lastKeyFetchTimestamp < oAuth2Properties.getSignatureVerification().getPublicKeyRefreshRateLimit()) {
            return false;
        }
        try {
            SignatureVerifier verifier = signatureVerifierClient.getSignatureVerifier();
            if (verifier != null) {
                setVerifier(verifier);
                lastKeyFetchTimestamp = t;
                log.debug("Public key retrieved from OAuth2 server to create SignatureVerifier");
                return true;
            }
        } catch (Exception ex) {
            log.error("could not get public key from OAuth2 server to create SignatureVerifier", ex);
        }
        return false;
    }
    /**
     * Trích xuất các JWT claim và gán vào decoded details của OAuth2Authentication.
     * Cách lấy thông tin chi tiết:
     *
     * <pre>
     * <code>
     *  SecurityContext securityContext = SecurityContextHolder.getContext();
     *  Authentication authentication = securityContext.getAuthentication();
     *  if (authentication != null) {
     *      Object details = authentication.getDetails();
     *      if (details instanceof OAuth2AuthenticationDetails) {
     *          Object decodedDetails = ((OAuth2AuthenticationDetails) details).getDecodedDetails();
     *          if (decodedDetails != null &amp;&amp; decodedDetails instanceof Map) {
     *             String detailFoo = ((Map) decodedDetails).get("foo");
     *          }
     *      }
     *  }
     * </code>
     *  </pre>
     * @param claims các claim của OAuth2JWTToken.
     * @return {@link OAuth2Authentication}.
     */
    @Override
    public OAuth2Authentication extractAuthentication(Map<String, ?> claims) {
        OAuth2Authentication authentication = super.extractAuthentication(claims);
        authentication.setDetails(claims);
        return authentication;
    }
}
