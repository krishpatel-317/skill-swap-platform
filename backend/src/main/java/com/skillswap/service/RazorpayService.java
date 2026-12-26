package com.skillswap.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Talks to Razorpay's Orders API (TEST mode) and verifies payment signatures on the server.
 *
 * SECURITY:
 * - Signature verification uses HMAC-SHA256(orderId + "|" + paymentId, RAZORPAY_KEY_SECRET)
 *   and constant-time comparison (MessageDigest.isEqual) to prevent timing attacks.
 * - When mock-mode=true (local dev / automated tests without live Razorpay keys),
 *   order IDs start with "order_mock_" while still verifying real HMAC-SHA256 signatures.
 */
@Slf4j
@Service
public class RazorpayService {

    private static final Pattern ORDER_ID_PATTERN = Pattern.compile("\"id\"\\s*:\\s*\"([^\"]+)\"");

    private final String keyId;
    private final String keySecret;
    private final boolean mockMode;
    private final HttpClient httpClient = HttpClient.newHttpClient();

    public RazorpayService(
            @Value("${app.razorpay.key-id:}") String keyId,
            @Value("${app.razorpay.key-secret:}") String keySecret,
            @Value("${app.razorpay.mock-mode:false}") boolean mockMode) {
        this.keyId = keyId == null ? "" : keyId.trim();
        this.keySecret = keySecret == null ? "" : keySecret.trim();
        this.mockMode = mockMode;
        if (!this.mockMode && (this.keyId.isBlank() || this.keySecret.isBlank())) {
            throw new IllegalStateException(
                    "RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be set when RAZORPAY_MOCK_MODE=false");
        }
    }

    public boolean isMockMode() {
        return mockMode;
    }

    public String getPublicKeyId() {
        return isMockMode() ? "rzp_test_mock_mode" : keyId;
    }

    public String createOrder(int amountPaise, String currency, String receipt) {
        if (isMockMode()) {
            String mockId = "order_mock_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
            log.info("Created Razorpay MOCK order {} for {} {} (receipt={})", mockId, amountPaise, currency, receipt);
            return mockId;
        }

        try {
            String payload = """
                    {"amount":%d,"currency":"%s","receipt":"%s"}
                    """.formatted(amountPaise, currency, receipt).trim();
            String basicAuth = Base64.getEncoder().encodeToString(
                    (keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.razorpay.com/v1/orders"))
                    .header("Authorization", "Basic " + basicAuth)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("Razorpay order creation failed ({}): {}", response.statusCode(), response.body());
                throw new IllegalStateException("Payment provider failed to create order");
            }

            Matcher matcher = ORDER_ID_PATTERN.matcher(response.body());
            if (!matcher.find()) {
                throw new IllegalStateException("Payment provider returned an unexpected response");
            }
            return matcher.group(1);
        } catch (IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error calling Razorpay API", e);
            throw new IllegalStateException("Could not reach payment provider");
        }
    }

    public boolean verifySignature(String orderId, String paymentId, String providedSignature) {
        if (providedSignature == null || providedSignature.isBlank()) {
            return false;
        }
        String expected = computeSignature(orderId, paymentId);
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                providedSignature.trim().toLowerCase().getBytes(StandardCharsets.UTF_8)
        );
    }

    public String computeSignature(String orderId, String paymentId) {
        String secret = isMockMode()
                ? (keySecret.isBlank() ? "mock-razorpay-test-secret" : keySecret)
                : keySecret;
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String data = orderId + "|" + paymentId;
            byte[] rawHmac = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(rawHmac);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to compute HMAC-SHA256 signature", e);
        }
    }
}
