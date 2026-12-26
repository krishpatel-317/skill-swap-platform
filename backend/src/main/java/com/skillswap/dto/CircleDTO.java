package com.skillswap.dto;

import com.skillswap.entity.Circle;
import com.skillswap.entity.CircleMember;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

public class CircleDTO {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class LegRequest {
        @NotNull(message = "Teacher user ID is required")
        private Long teacherId;

        @NotNull(message = "Learner user ID is required")
        private Long learnerId;

        @NotNull(message = "Skill ID is required")
        private Long teachSkillId;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateRequest {
        @NotNull
        @Size(min = 3, max = 3, message = "A circle must have exactly 3 legs (A->B, B->C, C->A)")
        @Valid
        private List<LegRequest> legs;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MemberResponse {
        private int position;
        private Long userId;
        private String username;
        private Long teachesUserId;
        private String teachesUsername;
        private Long teachSkillId;
        private String teachSkillName;
        private CircleMember.MemberStatus status;
        private LocalDateTime respondedAt;

        public static MemberResponse fromEntity(CircleMember m) {
            return MemberResponse.builder()
                    .position(m.getPosition())
                    .userId(m.getUser().getId())
                    .username(m.getUser().getUsername())
                    .teachesUserId(m.getTeachesUser().getId())
                    .teachesUsername(m.getTeachesUser().getUsername())
                    .teachSkillId(m.getTeachSkill().getId())
                    .teachSkillName(m.getTeachSkill().getDisplayName() != null
                            ? m.getTeachSkill().getDisplayName()
                            : m.getTeachSkill().getName())
                    .status(m.getStatus())
                    .respondedAt(m.getRespondedAt())
                    .build();
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private Circle.CircleStatus status;
        private Long createdById;
        private String createdByUsername;
        private LocalDateTime expiresAt;
        private LocalDateTime activatedAt;
        private LocalDateTime createdAt;
        private List<MemberResponse> members;

        public static Response fromEntity(Circle circle) {
            List<MemberResponse> sortedMembers = circle.getMembers().stream()
                    .sorted(Comparator.comparingInt(CircleMember::getPosition))
                    .map(MemberResponse::fromEntity)
                    .toList();

            return Response.builder()
                    .id(circle.getId())
                    .status(circle.getStatus())
                    .createdById(circle.getCreatedBy().getId())
                    .createdByUsername(circle.getCreatedBy().getUsername())
                    .expiresAt(circle.getExpiresAt())
                    .activatedAt(circle.getActivatedAt())
                    .createdAt(circle.getCreatedAt())
                    .members(sortedMembers)
                    .build();
        }
    }
}
