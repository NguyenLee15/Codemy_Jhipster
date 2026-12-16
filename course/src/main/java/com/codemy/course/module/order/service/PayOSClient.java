package com.codemy.course.module.order.service;

import com.codemy.course.config.ApplicationProperties;
import com.codemy.course.module.shared.exception.DomainAlertException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.SortedMap;
import java.util.TreeMap;

/**
 * Client gọi API PayOS để tạo liên kết thanh toán VietQR, tra cứu trạng thái và xác thực chữ ký webhook HMAC-SHA256.
 */
@Slf4j
@Service
public class PayOSClient {

    private static final String PAYOS_PAYMENT_REQUESTS_URL = "https://api-merchant.payos.vn/v2/payment-requests";
    private static final String HEADER_CLIENT_ID = "x-client-id";
    private static final String HEADER_API_KEY = "x-api-key";
    private static final String ENTITY_NAME = "payment";
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(15);

    private final ApplicationProperties applicationProperties;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public PayOSClient(ApplicationProperties applicationProperties, ObjectMapper objectMapper) {
        this.applicationProperties = applicationProperties;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
            .connectTimeout(REQUEST_TIMEOUT)
            .build();
    }

    public Map<String, Object> createPaymentLink(Long orderCode, BigDecimal amount, String description) {
        ApplicationProperties.Payment.PayOS config = applicationProperties.getPayment().getPayos();
        validateConfigured(config);

        BigInteger amountInVnd = amount.toBigInteger();
        String safeDescription = sanitizeDescription(orderCode, description);
        String signData = "amount=" + amountInVnd
            + "&cancelUrl=" + config.getCancelUrl()
            + "&description=" + safeDescription
            + "&orderCode=" + orderCode
            + "&returnUrl=" + config.getReturnUrl();

        Map<String, Object> body = new HashMap<>();
        body.put("orderCode", orderCode);
        body.put("amount", amountInVnd);
        body.put("description", safeDescription);
        body.put("cancelUrl", config.getCancelUrl());
        body.put("returnUrl", config.getReturnUrl());
        body.put("signature", hmacSha256(config.getChecksumKey(), signData));

        try {
            String jsonBody = objectMapper.writeValueAsString(body);
            HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(PAYOS_PAYMENT_REQUESTS_URL))
                .timeout(REQUEST_TIMEOUT)
                .header("Content-Type", "application/json")
                .header(HEADER_CLIENT_ID, config.getClientId())
                .header(HEADER_API_KEY, config.getApiKey())
                .POST(HttpRequest.BodyPublishers.ofString(jsonBody, StandardCharsets.UTF_8))
                .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                return parseCreateResponse(orderCode, response.body());
            }
            log.warn("PayOS API returned HTTP {}: {}", response.statusCode(), response.body());
            Map<String, Object> existing = tryRecoverExistingLink(orderCode, response.body());
            if (!existing.isEmpty()) {
                return existing;
            }
            throw new DomainAlertException(
                "Không thể tạo liên kết thanh toán PayOS",
                ENTITY_NAME,
                "payoscreatefailed"
            );
        } catch (DomainAlertException ex) {
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new DomainAlertException(
                "Yêu cầu kết nối PayOS bị gián đoạn",
                ENTITY_NAME,
                "payosconnectfailed"
            );
        } catch (Exception ex) {
            log.error("Failed to call PayOS payment-requests: {}", ex.getMessage(), ex);
            throw new DomainAlertException(
                "Không thể kết nối cổng thanh toán PayOS",
                ENTITY_NAME,
                "payosconnectfailed"
            );
        }
    }

    public boolean verifyWebhook(Map<String, Object> data, String signature) {
        String checksumKey = applicationProperties.getPayment().getPayos().getChecksumKey();
        if (data == null || signature == null || signature.trim().isEmpty()
            || checksumKey == null || checksumKey.trim().isEmpty()) {
            return false;
        }
        SortedMap<String, Object> sorted = new TreeMap<>(data);
        StringBuilder sb = new StringBuilder();
        for (Map.Entry<String, Object> entry : sorted.entrySet()) {
            if (sb.length() > 0) {
                sb.append('&');
            }
            String value = entry.getValue() != null ? String.valueOf(entry.getValue()) : "";
            sb.append(entry.getKey()).append('=').append(value);
        }
        String computed = hmacSha256(checksumKey, sb.toString());
        return MessageDigest.isEqual(
            computed.toLowerCase().getBytes(StandardCharsets.UTF_8),
            signature.trim().toLowerCase().getBytes(StandardCharsets.UTF_8)
        );
    }

    private Map<String, Object> parseCreateResponse(Long orderCode, String responseBody) throws Exception {
        if (responseBody == null) {
            throw new DomainAlertException("Cổng thanh toán PayOS trả về dữ liệu trống", ENTITY_NAME, "payoscreatefailed");
        }
        JsonNode root = objectMapper.readTree(responseBody);
        String code = root.path("code").asText();
        if ("00".equals(code)) {
            JsonNode data = root.path("data");
            Map<String, Object> result = new HashMap<>();
            result.put("checkoutUrl", data.path("checkoutUrl").asText());
            result.put("qrCode", data.path("qrCode").asText());
            result.put("paymentLinkId", data.path("paymentLinkId").asText());
            result.put("status", data.path("status").asText());
            return result;
        }
        if ("231".equals(code)) {
            return getPaymentLinkInformation(orderCode);
        }
        throw new DomainAlertException(
            "PayOS từ chối tạo giao dịch: " + root.path("desc").asText(),
            ENTITY_NAME,
            "payoscreatefailed"
        );
    }

    private Map<String, Object> tryRecoverExistingLink(Long orderCode, String responseBody) {
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            if ("231".equals(root.path("code").asText())) {
                return getPaymentLinkInformation(orderCode);
            }
        } catch (Exception ex) {
            log.warn("Unable to parse PayOS error body while recovering link {}: {}", orderCode, ex.getMessage());
        }
        return Collections.emptyMap();
    }

    public Map<String, Object> getPaymentLinkInformation(Long orderCode) {
        return getPaymentLinkInformation(String.valueOf(orderCode));
    }

    public Map<String, Object> getPaymentLinkInformation(String idOrOrderCode) {
        ApplicationProperties.Payment.PayOS config = applicationProperties.getPayment().getPayos();
        validateConfigured(config);
        try {
            String encodedId = java.net.URLEncoder.encode(idOrOrderCode, StandardCharsets.UTF_8);
            HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(PAYOS_PAYMENT_REQUESTS_URL + "/" + encodedId))
                .timeout(REQUEST_TIMEOUT)
                .header(HEADER_CLIENT_ID, config.getClientId())
                .header(HEADER_API_KEY, config.getApiKey())
                .GET()
                .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() >= 200 && response.statusCode() < 300 && response.body() != null) {
                JsonNode root = objectMapper.readTree(response.body());
                if ("00".equals(root.path("code").asText())) {
                    JsonNode data = root.path("data");
                    String paymentLinkId = data.path("id").asText();
                    Map<String, Object> result = new HashMap<>();
                    result.put("paymentLinkId", paymentLinkId);
                    result.put("checkoutUrl", "https://pay.payos.vn/web/" + paymentLinkId);
                    result.put("qrCode", data.path("qrCode").asText(""));
                    result.put("status", data.path("status").asText());
                    if (!data.path("amount").isMissingNode() && !data.path("amount").isNull()) {
                        result.put("amount", data.path("amount").decimalValue());
                    }
                    JsonNode transactions = data.path("transactions");
                    if (transactions.isArray() && !transactions.isEmpty()) {
                        String ref = transactions.get(0).path("reference").asText(null);
                        if (ref != null && !ref.isEmpty()) {
                            result.put("reference", ref);
                        }
                    }
                    return result;
                }
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        } catch (Exception ex) {
            log.warn("Unable to fetch existing PayOS link for orderCode {}: {}", idOrOrderCode, ex.getMessage());
        }
        return Collections.emptyMap();
    }

    private void validateConfigured(ApplicationProperties.Payment.PayOS config) {
        if (isBlank(config.getClientId()) || isBlank(config.getApiKey()) || isBlank(config.getChecksumKey())) {
            throw new DomainAlertException(
                "Chưa cấu hình thông tin kết nối PayOS (PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY)",
                ENTITY_NAME,
                "payosnotconfigured"
            );
        }
    }

    private String sanitizeDescription(Long orderCode, String description) {
        String safe = isBlank(description) ? "Don hang " + orderCode : description.trim();
        return safe.length() > 25 ? safe.substring(0, 25) : safe;
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }

    private String hmacSha256(String key, String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                String h = Integer.toHexString(0xff & b);
                if (h.length() == 1) {
                    hex.append('0');
                }
                hex.append(h);
            }
            return hex.toString();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to compute HMAC-SHA256", ex);
        }
    }
}
