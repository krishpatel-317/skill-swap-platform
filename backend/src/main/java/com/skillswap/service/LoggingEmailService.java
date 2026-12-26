package com.skillswap.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

/**
 * Console-only EmailService used in local dev and automated tests (app.mail.provider=console).
 */
@Slf4j
@Service
@ConditionalOnProperty(name = "app.mail.provider", havingValue = "console", matchIfMissing = true)
public class LoggingEmailService implements EmailService {

    @Override
    public void sendVerificationEmail(String toEmail, String username, String verificationLink) {
        log.info("============================================================");
        log.info("EMAIL VERIFICATION (console provider)");
        log.info("To:   {} ({})", toEmail, username);
        log.info("Link: {}", verificationLink);
        log.info("============================================================");
    }

    @Override
    public void sendPasswordResetEmail(String toEmail, String username, String resetLink) {
        log.info("============================================================");
        log.info("PASSWORD RESET (console provider)");
        log.info("To:   {} ({})", toEmail, username);
        log.info("Link: {}", resetLink);
        log.info("============================================================");
    }
}
