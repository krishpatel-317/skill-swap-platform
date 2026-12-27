package com.skillswap.dto;

import com.skillswap.entity.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class UserDTO {

    public static final String USERNAME_REGEX = "^[a-zA-Z0-9._-]{3,30}$";
    public static final String USERNAME_MSG =
            "Username must be 3-30 characters using only letters, numbers, dots, underscores, or hyphens (no @ or spaces)";

    /**
     * Public registration request.
     * SECURITY: No "role" field — the server always assigns Role.USER.
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RegisterRequest {

        @NotBlank(message = "Username is required")
        @Pattern(regexp = USERNAME_REGEX, message = USERNAME_MSG)
        private String username;

        @NotBlank(message = "Email is required")
        @Email(message = "Invalid email format")
        private String email;

        @NotBlank(message = "Password is required")
        @Size(min = 6, max = 100, message = "Password must be 6-100 characters")
        private String password;

        @Size(max = 100, message = "Display name cannot exceed 100 characters")
        private String displayName;

        @Size(max = 500, message = "Bio cannot exceed 500 characters")
        private String bio;
    }

    /**
     * Profile update request.
     * Password changes go strictly through POST /users/me/password after validating current password.
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class UpdateRequest {

        @NotBlank(message = "Username is required")
        @Size(min = 3, max = 50, message = "Username must be 3-50 characters")
        private String username;

        @NotBlank(message = "Email is required")
        @Email(message = "Invalid email format")
        private String email;

        @Size(max = 100, message = "Display name cannot exceed 100 characters")
        private String displayName;

        @Size(max = 500, message = "Bio cannot exceed 500 characters")
        private String bio;

        @Size(max = 200000, message = "Avatar image is too large (max ~150 KB)")
        @Pattern(
                regexp = "^$|^https?://.+|^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$",
                message = "Avatar must be an uploaded PNG, JPEG, or WebP image (or valid http/https URL)"
        )
        private String avatarUrl;

        @Size(max = 64, message = "Timezone cannot exceed 64 characters")
        private String timezone;

        @Size(max = 255, message = "Languages cannot exceed 255 characters")
        private String languages;

        private Boolean passportPublic;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ChangePasswordRequest {

        @NotBlank(message = "Current password is required")
        private String currentPassword;

        @NotBlank(message = "New password is required")
        @Size(min = 6, max = 100, message = "New password must be 6-100 characters")
        private String newPassword;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private String username;
        private String email;
        private String displayName;
        private String bio;
        private String avatarUrl;
        private String timezone;
        private String languages;
        private User.Role role;
        private boolean emailVerified;
        private boolean passportPublic;
        private BigDecimal avgRating;
        private int reviewCount;
        private int completedTeachCount;
        private LocalDateTime createdAt;
        /** Populated only when the user updates their username so the session stays valid. */
        private String token;

        public static Response fromEntity(User user) {
            return Response.builder()
                    .id(user.getId())
                    .username(user.getUsername())
                    .email(user.getEmail())
                    .displayName(user.getDisplayName())
                    .bio(user.getBio())
                    .avatarUrl(user.getAvatarUrl())
                    .timezone(user.getTimezone())
                    .languages(user.getLanguages())
                    .role(user.getRole())
                    .emailVerified(user.isEmailVerified())
                    .passportPublic(user.isPassportPublic())
                    .avgRating(user.getAvgRating())
                    .reviewCount(user.getReviewCount())
                    .completedTeachCount(user.getCompletedTeachCount())
                    .createdAt(user.getCreatedAt())
                    .build();
        }
    }
}
