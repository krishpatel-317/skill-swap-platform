package com.skillswap.dto;

import com.skillswap.entity.SkillProofLink;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

public class SkillProofLinkDTO {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Request {

        @NotBlank(message = "Title is required")
        @Size(max = 150, message = "Title cannot exceed 150 characters")
        private String title;

        @NotBlank(message = "URL is required")
        @Size(max = 500, message = "URL cannot exceed 500 characters")
        @Pattern(
                regexp = "^https?://.+",
                message = "URL must start with http:// or https://"
        )
        private String url;

        @NotNull(message = "Proof type is required")
        private SkillProofLink.ProofType proofType;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private Long skillId;
        private String title;
        private String url;
        private SkillProofLink.ProofType proofType;
        private LocalDateTime createdAt;

        public static Response fromEntity(SkillProofLink link) {
            return Response.builder()
                    .id(link.getId())
                    .skillId(link.getSkill().getId())
                    .title(link.getTitle())
                    .url(link.getUrl())
                    .proofType(link.getProofType())
                    .createdAt(link.getCreatedAt())
                    .build();
        }
    }
}
