package com.skillswap.service;

import com.skillswap.entity.EmailVerificationToken;
import com.skillswap.entity.User;
import com.skillswap.repository.EmailVerificationTokenRepository;
import com.skillswap.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Handles email verification tokens:
 * - Generates a cryptographically random raw token (sent in the email link).
 * - Stores only the SHA-256 hash in the database (safe even if DB leaks).
 * - Tokens expire after 24 hours and can only be used once.
 */
@Service
@RequiredArgsConstructor
public class EmailVerificationService {

    private static final int TOKEN_EXPIRY_HOURS = 24;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final EmailVerificationTokenRepository tokenRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final WalletService walletService;

    @Value("${app.cors.allowed-origins:http://localhost:5173}")
    private String frontendBaseUrl;

    @Transactional
    public String createAndSendToken(User user) {
        // Invalidate any previous unused tokens for this user
        tokenRepository.invalidateActiveTokensForUser(user.getId(), LocalDateTime.now());

        String rawToken = generateRandomToken();
        String tokenHash = sha256Hex(rawToken);

        EmailVerificationToken token = EmailVerificationToken.builder()
                .user(user)
                .tokenHash(tokenHash)
                .expiresAt(LocalDateTime.now().plusHours(TOKEN_EXPIRY_HOURS))
                .build();
        tokenRepository.save(token);

        String baseUrl = frontendBaseUrl.split(",")[0].trim();
        String verificationLink = baseUrl + "/verify-email?token=" + rawToken;
        emailService.sendVerificationEmail(user.getEmail(), user.getUsername(), verificationLink);

        return rawToken;
    }

    @Transactional
    public User verifyToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new IllegalArgumentException("Verification token is required");
        }

        String tokenHash = sha256Hex(rawToken.trim());
        EmailVerificationToken token = tokenRepository.findByTokenHashWithUser(tokenHash)
                .orElseThrow(() -> new IllegalArgumentException("Invalid verification token"));

        if (token.isUsed()) {
            throw new IllegalArgumentException("Verification token has already been used");
        }
        if (token.isExpired()) {
            throw new IllegalArgumentException("Verification token has expired");
        }

        LocalDateTime now = LocalDateTime.now();
        token.setUsedAt(now);
        tokenRepository.save(token);

        User user = token.getUser();
        if (!user.isEmailVerified()) {
            user.setEmailVerified(true);
            user.setEmailVerifiedAt(now);
            userRepository.save(user);
        }
        // Strictly once per user forever (idempotent via signup-bonus:{userId})
        walletService.grantSignupBonusIfEligible(user.getId());

        return user;
    }

    @Transactional
    public void resendVerification(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));

        if (user.isEmailVerified()) {
            throw new IllegalStateException("Email is already verified");
        }

        createAndSendToken(user);
    }

    public static String sha256Hex(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm not available", e);
        }
    }

    private String generateRandomToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
