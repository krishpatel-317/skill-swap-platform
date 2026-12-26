package com.skillswap.service;

import com.skillswap.entity.User;
import com.skillswap.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailVerificationService emailVerificationService;
    private final WalletService walletService;

    @Transactional
    public User registerUser(User user) {
        String normalizedUsername = user.getUsername().trim();
        String normalizedEmail = user.getEmail().trim().toLowerCase();

        if (userRepository.existsByUsername(normalizedUsername)) {
            throw new IllegalArgumentException(
                    "Username already taken: " + normalizedUsername);
        }
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new IllegalArgumentException(
                    "Email already registered: " + normalizedEmail);
        }

        user.setUsername(normalizedUsername);
        user.setEmail(normalizedEmail);
        if (user.getDisplayName() == null || user.getDisplayName().isBlank()) {
            user.setDisplayName(normalizedUsername);
        }
        user.setPassword(passwordEncoder.encode(user.getPassword()));

        // SECURITY FIX: Public registration ALWAYS assigns Role.USER
        user.setRole(User.Role.USER);
        user.setEmailVerified(false);
        user.setEmailVerifiedAt(null);

        User saved = userRepository.save(user);
        walletService.createWalletIfMissing(saved);
        emailVerificationService.createAndSendToken(saved);
        return saved;
    }

    @Transactional(readOnly = true)
    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found with ID: " + id));
    }

    @Transactional(readOnly = true)
    public User getUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found: " + username));
    }

    /**
     * SECURITY FIX: Users may only update their own account.
     * Changing email resets emailVerified and sends a fresh verification link.
     */
    @Transactional
    public User updateUser(Long id, User updatedUser, String requesterUsername) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found with ID: " + id));

        if (!user.getUsername().equals(requesterUsername)) {
            throw new AccessDeniedException("You can only update your own account");
        }

        String newUsername = updatedUser.getUsername().trim();
        String newEmail = updatedUser.getEmail().trim().toLowerCase();

        if (!user.getUsername().equals(newUsername)
                && userRepository.existsByUsername(newUsername)) {
            throw new IllegalArgumentException("Username already taken: " + newUsername);
        }
        if (!user.getEmail().equalsIgnoreCase(newEmail)
                && userRepository.existsByEmail(newEmail)) {
            throw new IllegalArgumentException("Email already registered: " + newEmail);
        }

        boolean emailChanged = !user.getEmail().equalsIgnoreCase(newEmail);

        user.setUsername(newUsername);
        user.setEmail(newEmail);
        if (updatedUser.getDisplayName() != null) {
            user.setDisplayName(updatedUser.getDisplayName().trim());
        }
        user.setBio(updatedUser.getBio());
        user.setAvatarUrl(updatedUser.getAvatarUrl() != null && updatedUser.getAvatarUrl().isBlank()
                ? null : updatedUser.getAvatarUrl());
        user.setTimezone(updatedUser.getTimezone());
        user.setLanguages(updatedUser.getLanguages());
        user.setPassportPublic(updatedUser.isPassportPublic());

        if (updatedUser.getPassword() != null && !updatedUser.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(updatedUser.getPassword()));
        }

        if (emailChanged) {
            user.setEmailVerified(false);
            user.setEmailVerifiedAt(null);
        }

        User saved = userRepository.save(user);
        if (emailChanged) {
            emailVerificationService.createAndSendToken(saved);
        }
        return saved;
    }

    @Transactional
    public void deleteUser(Long id, String requesterUsername) {
        User requester = userRepository.findByUsername(requesterUsername)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found: " + requesterUsername));

        if (requester.getRole() != User.Role.ADMIN) {
            throw new AccessDeniedException("Only admin can delete users");
        }

        User user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found with ID: " + id));

        userRepository.delete(user);
    }
}
