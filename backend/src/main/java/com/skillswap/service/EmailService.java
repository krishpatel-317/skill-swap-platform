package com.skillswap.service;

/**
 * Abstraction for transactional emails (verification + password reset).
 * Production uses HttpEmailService (Resend HTTP API).
 * Local dev and automated tests use LoggingEmailService.
 */
public interface EmailService {

    void sendVerificationEmail(String toEmail, String username, String verificationLink);

    void sendPasswordResetEmail(String toEmail, String username, String resetLink);
}
