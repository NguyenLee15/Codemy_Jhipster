package com.codemy.course.module.order.security;

import com.codemy.course.config.ApplicationProperties;
import com.codemy.course.module.order.service.dto.PaymentCallbackRequest;
import com.codemy.course.module.shared.exception.DomainAlertException;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Locale;

/**
 * Xác thực chữ ký HMAC-SHA256 của webhook cổng thanh toán (từ chối ngay nếu thiếu cấu hình hoặc sai chữ ký).
 */
@Component
public class PaymentWebhookVerifier {

    private static final String ENTITY_NAME = "payment";
    private static final String HMAC_SHA256 = "HmacSHA256";

    private final ApplicationProperties applicationProperties;

    public PaymentWebhookVerifier(ApplicationProperties applicationProperties) {
        this.applicationProperties = applicationProperties;
    }

    public void verify(PaymentCallbackRequest request, String signature) {
        String secret = applicationProperties.getPayment().getWebhookSecret();
        if (secret == null || secret.trim().isEmpty()) {
            throw new DomainAlertException("Chưa cấu hình khóa bí mật webhook", ENTITY_NAME, "webhooksecretmissing");
        }
        if (signature == null || signature.trim().isEmpty()) {
            throw new DomainAlertException("Thiếu chữ ký xác thực webhook", ENTITY_NAME, "invalidwebhooksignature");
        }

        String expected = computeSignature(request, secret);
        boolean matched = MessageDigest.isEqual(
            expected.getBytes(StandardCharsets.UTF_8),
            signature.trim().toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8)
        );
        if (!matched) {
            throw new DomainAlertException("Chữ ký webhook không hợp lệ", ENTITY_NAME, "invalidwebhooksignature");
        }
    }

    public String computeSignature(PaymentCallbackRequest request, String secret) {
        String canonical = String.join(
            "|",
            safe(request.getOrderCode()),
            safe(request.getIdempotencyKey()),
            safe(request.getTransactionCode()),
            request.getAmount() != null ? request.getAmount().toPlainString() : ""
        );
        try {
            Mac mac = Mac.getInstance(HMAC_SHA256);
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), HMAC_SHA256));
            byte[] raw = mac.doFinal(canonical.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(raw.length * 2);
            for (byte b : raw) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException | InvalidKeyException ex) {
            throw new IllegalStateException("Failed to compute HMAC-SHA256 signature", ex);
        }
    }

    private String safe(String value) {
        return value != null ? value : "";
    }
}
