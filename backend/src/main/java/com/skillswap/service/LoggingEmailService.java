package com.skillswap.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * Dev-friendly EmailService that logs emails to the console instead of needing SMTP.
 */
@Slf4j
@Service
public class LoggingEmailService implements EmailService {

    @Override
    public void sendVerificationEmail(String toEmail, String username, String verificationLink) {
        log.info("============================================================");
        log.info("EMAIL VERIFICATION (console mode)");
        log.info("To:   {} ({})", toEmail, username);
        log.info("Link: {}", verificationLink);
        log.info("============================================================");
    }
}
