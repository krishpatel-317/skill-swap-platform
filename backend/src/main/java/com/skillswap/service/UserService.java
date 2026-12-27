package com.skillswap.service;

import com.skillswap.dto.UserDTO;
import com.skillswap.entity.User;
import com.skillswap.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class UserService {

    private static final Pattern USERNAME_PATTERN = Pattern.compile(UserDTO.USERNAME_REGEX);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailVerificationService emailVerificationService;
    private final WalletService walletService;

    private void validateUsernameFormat(String username, String email) {
        if (!USERNAME_PATTERN.matcher(username).matches()) {
            throw new IllegalArgumentException(UserDTO.USERNAME_MSG);
        }
        if (username.equalsIgnoreCase(email)) {
            throw new IllegalArgumentException("Username must be different from your email address");
        }
    }

    @Transactional
    public User registerUser(User user) {
        String normalizedUsername = user.getUsername().trim();
        String normalizedEmail = user.getEmail().trim().toLowerCase();

        validateUsernameFormat(normalizedUsername, normalizedEmail);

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

        // Allow legacy usernames containing '@' to save other fields, but enforce rules whenever changed
        if (!user.getUsername().equals(newUsername)) {
            validateUsernameFormat(newUsername, newEmail);
            if (userRepository.existsByUsername(newUsername)) {
                throw new IllegalArgumentException("Username already taken: " + newUsername);
            }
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
    public void changePassword(String username, String currentPassword, String newPassword) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));

        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        if (currentPassword.equals(newPassword)) {
            throw new IllegalArgumentException("New password must be different from your current password");
        }
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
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
