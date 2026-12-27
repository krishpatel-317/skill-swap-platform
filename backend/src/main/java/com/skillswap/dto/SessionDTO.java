package com.skillswap.dto;

import com.skillswap.entity.LearningSession;
import com.skillswap.entity.SessionDispute;
import com.skillswap.entity.SessionGoal;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

public class SessionDTO {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateRequest {
        @NotNull(message = "Session type is required")
        private LearningSession.SessionType sessionType;

        @NotNull(message = "Skill ID is required")
        private Long skillId;

        private Long swapRequestId;
        private Long circleId;

        @NotNull(message = "Scheduled time is required")
        private LocalDateTime scheduledAt;

        @Min(value = 15, message = "Duration must be at least 15 minutes")
        @Max(value = 240, message = "Duration cannot exceed 240 minutes")
        @Builder.Default
        private Integer durationMinutes = 60;

        @Pattern(
                regexp = "^$|^https?://.+",
                message = "Meeting link must start with http:// or https://"
        )
        @Size(max = 500)
        private String meetingLink;

        @NotNull(message = "Goals are required")
        @Size(min = 2, max = 3, message = "Every session must have 2 to 3 goals")
        private List<@NotBlank @Size(max = 255) String> goals;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MeetingLinkRequest {
        @Pattern(
                regexp = "^$|^https?://.+",
                message = "Meeting link must start with http:// or https://"
        )
        @Size(max = 500)
        private String meetingLink;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CancelRequest {
        @Size(max = 500)
        private String reason;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class DisputeRequest {
        @NotBlank(message = "Dispute reason is required")
        @Size(max = 1000)
        private String reason;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ResolveDisputeRequest {
        @NotNull(message = "Resolution is required")
        private SessionDispute.DisputeResolution resolution;

        @Size(max = 1000)
        private String adminNotes;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class GoalResponse {
        private Long id;
        private String goalText;
        private boolean done;
        private int sortOrder;

        public static GoalResponse fromEntity(SessionGoal g) {
            return GoalResponse.builder()
                    .id(g.getId())
                    .goalText(g.getGoalText())
                    .done(g.isDone())
                    .sortOrder(g.getSortOrder())
                    .build();
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private LearningSession.SessionType sessionType;
        private LearningSession.SessionStatus status;
        private Long skillId;
        private String skillName;
        private Long teacherId;
        private String teacherUsername;
        private Long learnerId;
        private String learnerUsername;
        private Long swapRequestId;
        private Long circleId;
        private LocalDateTime scheduledAt;
        private int durationMinutes;
        private String meetingLink;
        private int feeAmount;
        private int depositPerUser;
        private boolean learnerLocked;
        private boolean teacherLocked;
        private LocalDateTime autoCompleteAt;
        private LocalDateTime completedAt;
        private String cancelReason;
        private List<GoalResponse> goals;
        private long confirmationCount;

        public static Response fromEntity(LearningSession s, long confirmationCount) {
            return Response.builder()
                    .id(s.getId())
                    .sessionType(s.getSessionType())
                    .status(s.getStatus())
                    .skillId(s.getSkill().getId())
                    .skillName(s.getSkill().getDisplayName() != null
                            ? s.getSkill().getDisplayName() : s.getSkill().getName())
                    .teacherId(s.getTeacher().getId())
                    .teacherUsername(s.getTeacher().getUsername())
                    .learnerId(s.getLearner().getId())
                    .learnerUsername(s.getLearner().getUsername())
                    .swapRequestId(s.getSwapRequest() != null ? s.getSwapRequest().getId() : null)
                    .circleId(s.getCircle() != null ? s.getCircle().getId() : null)
                    .scheduledAt(s.getScheduledAt())
                    .durationMinutes(s.getDurationMinutes())
                    .meetingLink(s.getMeetingLink())
                    .feeAmount(s.getFeeAmount())
                    .depositPerUser(s.getDepositPerUser())
                    .learnerLocked(s.isLearnerLocked())
                    .teacherLocked(s.isTeacherLocked())
                    .autoCompleteAt(s.getAutoCompleteAt())
                    .completedAt(s.getCompletedAt())
                    .cancelReason(s.getCancelReason())
                    .goals(s.getGoals().stream()
                            .sorted(Comparator.comparingInt(SessionGoal::getSortOrder))
                            .map(GoalResponse::fromEntity)
                            .toList())
                    .confirmationCount(confirmationCount)
                    .build();
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class DisputeResponse {
        private Long id;
        private Long sessionId;
        private String teacherUsername;
        private String learnerUsername;
        private String skillName;
        private int feeAmount;
        private int depositPerUser;
        private String raisedByUsername;
        private String reason;
        private SessionDispute.DisputeStatus status;
        private SessionDispute.DisputeResolution resolution;
        private String adminUsername;
        private String adminNotes;
        private LocalDateTime resolvedAt;
        private LocalDateTime createdAt;

        public static DisputeResponse fromEntity(SessionDispute d) {
            LearningSession s = d.getSession();
            return DisputeResponse.builder()
                    .id(d.getId())
                    .sessionId(s.getId())
                    .teacherUsername(s.getTeacher().getUsername())
                    .learnerUsername(s.getLearner().getUsername())
                    .skillName(s.getSkill().getDisplayName() != null
                            ? s.getSkill().getDisplayName() : s.getSkill().getName())
                    .feeAmount(s.getFeeAmount())
                    .depositPerUser(s.getDepositPerUser())
                    .raisedByUsername(d.getRaisedBy().getUsername())
                    .reason(d.getReason())
                    .status(d.getStatus())
                    .resolution(d.getResolution())
                    .adminUsername(d.getAdmin() != null ? d.getAdmin().getUsername() : null)
                    .adminNotes(d.getAdminNotes())
                    .resolvedAt(d.getResolvedAt())
                    .createdAt(d.getCreatedAt())
                    .build();
        }
    }
}
