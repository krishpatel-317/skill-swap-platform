package com.skillswap.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

public class MatchingDTO {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SkillLeg {
        private Long fromUserId;
        private String fromUsername;
        private Long toUserId;
        private String toUsername;
        private Long skillId;
        private String skillName;
        private String skillDisplayName;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class DirectMatch {
        private Long partnerId;
        private String partnerUsername;
        private String partnerDisplayName;
        private SkillLeg youTeach;
        private SkillLeg theyTeach;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CircleMatch {
        /** Ordered 3-leg cycle: legs[0] (you->B), legs[1] (B->C), legs[2] (C->you). */
        private List<SkillLeg> legs;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MatchesResponse {
        private List<DirectMatch> directMatches;
        private List<CircleMatch> circleMatches;
    }
}
