package com.skillswap.dto;

import com.skillswap.entity.Skill;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

public class SkillDTO {

    /**
     * Skill create/update request.
     * SECURITY: No "ownerId" field — owner always comes from the logged-in user's JWT.
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Request {

        @NotBlank(message = "Skill name is required")
        @Size(max = 120, message = "Skill name cannot exceed 120 characters")
        private String name;

        @Size(max = 80, message = "Category cannot exceed 80 characters")
        private String category;

        @Size(max = 500, message = "Description cannot exceed 500 characters")
        private String description;

        @NotNull(message = "Skill level is required")
        private Skill.SkillLevel level;

        /** Defaults to TEACH when omitted. */
        private Skill.SkillIntent intent;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private String name;
        private String displayName;
        private String category;
        private String description;
        private Skill.SkillLevel level;
        private Skill.SkillIntent intent;
        private boolean active;
        private Long ownerId;
        private String ownerUsername;
        private LocalDateTime createdAt;

        public static Response fromEntity(Skill skill) {
            return Response.builder()
                    .id(skill.getId())
                    .name(skill.getName())
                    .displayName(skill.getDisplayName() != null ? skill.getDisplayName() : skill.getName())
                    .category(skill.getCategory())
                    .description(skill.getDescription())
                    .level(skill.getLevel())
                    .intent(skill.getIntent())
                    .active(skill.isActive())
                    .ownerId(skill.getOwner().getId())
                    .ownerUsername(skill.getOwner().getUsername())
                    .createdAt(skill.getCreatedAt())
                    .build();
        }
    }
}
