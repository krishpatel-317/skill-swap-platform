package com.skillswap.dto;

import com.skillswap.entity.Skill;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class PassportDTO {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SkillCard {
        private Long id;
        private String displayName;
        private String category;
        private String description;
        private Skill.SkillLevel level;
        private List<SkillProofLinkDTO.Response> proofLinks;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ReviewCard {
        private String reviewerUsername;
        private int rating;
        private String comment;
        private LocalDateTime createdAt;
    }

    /**
     * Public Skills Passport — NEVER exposes private fields (email, password, wallet, messages).
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private String username;
        private String displayName;
        private String bio;
        private String avatarUrl;
        private String timezone;
        private String languages;
        private boolean emailVerified;
        private BigDecimal avgRating;
        private int reviewCount;
        private int completedTeachCount;
        private long uniqueLearnersTaught;
        private LocalDateTime memberSince;
        private List<SkillCard> teachSkills;
        private List<SkillCard> learnSkills;
        private List<ReviewCard> recentReviews;
    }
}
