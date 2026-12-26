package com.skillswap.service;

/**
 * Abstraction for sending emails.
 * In local dev, LoggingEmailService prints verification links to the console.
 * In production, plug in an SMTP implementation (JavaMailSender) via env vars.
 */
public interface EmailService {

    void sendVerificationEmail(String toEmail, String username, String verificationLink);
}
