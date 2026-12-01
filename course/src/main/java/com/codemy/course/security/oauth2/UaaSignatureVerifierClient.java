package com.codemy.course.security.oauth2;

import com.codemy.course.config.oauth2.OAuth2Properties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.cloud.client.discovery.DiscoveryClient;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.security.jwt.crypto.sign.RsaVerifier;
import org.springframework.security.jwt.crypto.sign.SignatureVerifier;
import org.springframework.security.oauth2.common.exceptions.InvalidClientException;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

/**
 * Client lấy public key từ UAA để tạo {@link SignatureVerifier}.
 */
// Giữ lại stack spring-security-oauth2 legacy của JHipster UAA.
@SuppressWarnings("deprecation")
@Slf4j
@Component
public class UaaSignatureVerifierClient implements OAuth2SignatureVerifierClient {
    private final RestTemplate restTemplate;
    protected final OAuth2Properties oAuth2Properties;

    public UaaSignatureVerifierClient(DiscoveryClient discoveryClient, @Qualifier("loadBalancedRestTemplate") RestTemplate restTemplate,
                                  OAuth2Properties oAuth2Properties) {
        this.restTemplate = restTemplate;
        this.oAuth2Properties = oAuth2Properties;
        // Tải danh sách UAA server khả dụng
        discoveryClient.getServices();
    }

    /**
     * Lấy public key từ UAA.
     *
     * @return public key dùng để xác thực JWT token; hoặc {@code null}.
     */
    @Override
    public SignatureVerifier getSignatureVerifier() {
        try {
            HttpEntity<Void> request = new HttpEntity<>(new HttpHeaders());
            Map<?, ?> body = restTemplate
                .exchange(getPublicKeyEndpoint(), HttpMethod.GET, request, Map.class)
                .getBody();
            Object value = body != null ? body.get("value") : null;
            if (!(value instanceof String) || ((String) value).trim().isEmpty()) {
                log.warn("UAA returned empty public key payload");
                return null;
            }
            return new RsaVerifier((String) value);
        } catch (IllegalStateException ex) {
            log.warn("could not contact UAA to get public key");
            return null;
        }
    }

    /**
     * Trả về URI endpoint đã cấu hình để lấy public key.
     *
     * @return URI endpoint đã cấu hình để lấy public key.
     */
    private String getPublicKeyEndpoint() {
        String tokenEndpointUrl = oAuth2Properties.getSignatureVerification().getPublicKeyEndpointUri();
        if (tokenEndpointUrl == null) {
            throw new InvalidClientException("no token endpoint configured in application properties");
        }
        return tokenEndpointUrl;
    }
}
