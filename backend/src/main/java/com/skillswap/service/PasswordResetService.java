package com.skillswap.service;

import com.skillswap.entity.PasswordResetToken;
import com.skillswap.entity.User;
import com.skillswap.repository.PasswordResetTokenRepository;
import com.skillswap.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Optional;

/**
 * Forgot / reset password flow:
 * - Never reveals whether an email exists (prevents account enumeration).
 * - Stores only SHA-256 hash of a random 32-byte token.
 * - Expires after 30 minutes and can be used strictly once.
 */
@Service
@RequiredArgsConstructor
public class PasswordResetService {

    private static final int EXPIRY_MINUTES = 30;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final PasswordResetTokenRepository tokenRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    @Value("${app.cors.allowed-origins:http://localhost:5173}")
    private String frontendBaseUrl;

    @Transactional
    public Optional<String> requestReset(String email) {
        if (email == null || email.isBlank()) {
            return Optional.empty();
        }
        String normalizedEmail = email.trim().toLowerCase();
        Optional<User> userOpt = userRepository.findByEmail(normalizedEmail);
        if (userOpt.isEmpty()) {
            return Optional.empty();
        }

        User user = userOpt.get();
        tokenRepository.invalidateActiveTokensForUser(user.getId(), LocalDateTime.now());

        String rawToken = generateRandomToken();
        String tokenHash = EmailVerificationService.sha256Hex(rawToken);

        tokenRepository.save(PasswordResetToken.builder()
                .user(user)
                .tokenHash(tokenHash)
                .expiresAt(LocalDateTime.now().plusMinutes(EXPIRY_MINUTES))
                .build());

        String baseUrl = frontendBaseUrl.split(",")[0].trim();
        String resetLink = baseUrl + "/reset-password?token=" + rawToken;
        emailService.sendPasswordResetEmail(user.getEmail(), user.getUsername(), resetLink);

        return Optional.of(rawToken);
    }

    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new IllegalArgumentException("Reset token is required");
        }
        if (newPassword == null || newPassword.length() < 6 || newPassword.length() > 100) {
            throw new IllegalArgumentException("Password must be 6-100 characters");
        }

        String hash = EmailVerificationService.sha256Hex(rawToken.trim());
        PasswordResetToken token = tokenRepository.findByTokenHashWithUser(hash)
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired reset link"));

        if (token.isUsed()) {
            throw new IllegalArgumentException("This reset link has already been used");
        }
        if (token.isExpired()) {
            throw new IllegalArgumentException("This reset link has expired");
        }

        LocalDateTime now = LocalDateTime.now();
        token.setUsedAt(now);
        tokenRepository.save(token);

        User user = token.getUser();
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    private String generateRandomToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
