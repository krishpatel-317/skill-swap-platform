package com.skillswap.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

/**
 * Sends real transactional emails via Resend's HTTP API (POST https://api.resend.com/emails).
 * Enabled when app.mail.provider=resend (default in production).
 */
@Slf4j
@Service
@ConditionalOnProperty(name = "app.mail.provider", havingValue = "resend")
public class HttpEmailService implements EmailService {

    private final String apiKey;
    private final String fromAddress;
    private final String apiUrl;
    private final HttpClient httpClient;

    public HttpEmailService(
            @Value("${app.mail.resend-api-key:}") String apiKey,
            @Value("${app.mail.from:}") String fromAddress,
            @Value("${app.mail.resend-api-url:https://api.resend.com/emails}") String apiUrl) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("RESEND_API_KEY must be set when app.mail.provider=resend");
        }
        if (fromAddress == null || fromAddress.isBlank()) {
            throw new IllegalStateException("MAIL_FROM must be set when app.mail.provider=resend");
        }
        this.apiKey = apiKey.trim();
        this.fromAddress = fromAddress.trim();
        this.apiUrl = apiUrl.trim();
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    @Override
    public void sendVerificationEmail(String toEmail, String username, String verificationLink) {
        String subject = "Verify your SkillSwap email";
        String html = """
                <div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;margin:0 auto;color:#241B19;">
                  <h2 style="margin-bottom:8px;">Confirm your email address</h2>
                  <p>Hi %s,</p>
                  <p>Click the button below to verify your email and unlock your 3 welcome credits on SkillSwap. This link expires in 24 hours.</p>
                  <p style="margin:24px 0;">
                    <a href="%s" style="background:#7C2D36;color:#FFF9F4;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;">
                      Verify email
                    </a>
                  </p>
                  <p style="font-size:12px;color:#665953;">Or copy this link into your browser:<br/>%s</p>
                </div>
                """.formatted(escapeHtml(username), escapeHtml(verificationLink), escapeHtml(verificationLink));
        sendEmail(toEmail, subject, html);
    }

    @Override
    public void sendPasswordResetEmail(String toEmail, String username, String resetLink) {
        String subject = "Reset your SkillSwap password";
        String html = """
                <div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;margin:0 auto;color:#241B19;">
                  <h2 style="margin-bottom:8px;">Reset your password</h2>
                  <p>Hi %s,</p>
                  <p>We received a request to reset your SkillSwap password. This link expires in 30 minutes and can be used once.</p>
                  <p style="margin:24px 0;">
                    <a href="%s" style="background:#7C2D36;color:#FFF9F4;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;">
                      Choose a new password
                    </a>
                  </p>
                  <p style="font-size:12px;color:#665953;">If you did not request this, you can safely ignore this email.<br/>%s</p>
                </div>
                """.formatted(escapeHtml(username), escapeHtml(resetLink), escapeHtml(resetLink));
        sendEmail(toEmail, subject, html);
    }

    private void sendEmail(String toEmail, String subject, String html) {
        String jsonBody = """
                {"from":"%s","to":["%s"],"subject":"%s","html":"%s"}
                """.formatted(
                escapeJson(fromAddress),
                escapeJson(toEmail),
                escapeJson(subject),
                escapeJson(html)
        ).trim();

        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(apiUrl))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("Resend email delivery failed ({}): {}", response.statusCode(), response.body());
                throw new IllegalStateException("Failed to send email");
            }
        } catch (IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error calling email provider HTTP API", e);
            throw new IllegalStateException("Email service is temporarily unavailable");
        }
    }

    private String escapeJson(String s) {
        return s.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\r", "\\r")
                .replace("\n", "\\n");
    }

    private String escapeHtml(String s) {
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
