package com.skillswap.controller;

import com.skillswap.entity.GroupClass;
import com.skillswap.entity.GroupClassEnrollment;
import com.skillswap.entity.Skill;
import com.skillswap.entity.User;
import com.skillswap.repository.GroupClassEnrollmentRepository;
import com.skillswap.repository.GroupClassRepository;
import com.skillswap.repository.SkillRepository;
import com.skillswap.repository.UserRepository;
import com.skillswap.service.NotificationService;
import com.skillswap.service.WalletService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.skillswap.entity.CreditLedgerEntry;

/**
 * Group classes: max 5 learners per class.
 * Teacher eligibility rule: >= 5 completed teaching sessions AND >= 4.5 avg rating.
 * Priority enrollment costs 1 extra credit (PRIORITY_FEE) recorded in the wallet ledger.
 */
@RestController
@RequestMapping("/group-classes")
@RequiredArgsConstructor
public class GroupClassController {

    private static final int MIN_TEACH_SESSIONS = 5;
    private static final BigDecimal MIN_AVG_RATING = new BigDecimal("4.50");
    private static final int MAX_LEARNERS_CAP = 5;
    private static final int PRIORITY_FEE = 1;

    private final GroupClassRepository classRepository;
    private final GroupClassEnrollmentRepository enrollmentRepository;
    private final SkillRepository skillRepository;
    private final UserRepository userRepository;
    private final WalletService walletService;
    private final NotificationService notificationService;

    @Data
    public static class CreateRequest {
        @NotNull private Long skillId;
        @NotBlank @Size(max = 150) private String title;
        @Size(max = 1000) private String description;
        @NotNull private LocalDateTime scheduledAt;
        @Min(15) @Max(240) private Integer durationMinutes = 60;
        @Pattern(regexp = "^$|^https?://.+", message = "Meeting link must start with http:// or https://")
        private String meetingLink;
        @Min(1) @Max(5) private Integer maxLearners = 5;
    }

    @Data
    public static class EnrollRequest {
        private Boolean priority = false;
    }

    @Data
    @Builder
    public static class ClassResponse {
        private Long id;
        private Long teacherId;
        private String teacherUsername;
        private Long skillId;
        private String skillName;
        private String title;
        private String description;
        private LocalDateTime scheduledAt;
        private int durationMinutes;
        private String meetingLink;
        private int maxLearners;
        private long enrolledCount;
        private GroupClass.GroupClassStatus status;
        private LocalDateTime createdAt;
    }

    @PostMapping
    @Transactional
    public ResponseEntity<ClassResponse> createClass(
            @Valid @RequestBody CreateRequest req,
            @AuthenticationPrincipal UserDetails userDetails) {

        User teacher = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (teacher.getCompletedTeachCount() < MIN_TEACH_SESSIONS
                || teacher.getAvgRating().compareTo(MIN_AVG_RATING) < 0) {
            throw new IllegalStateException(
                    "To host a group class, you need at least 5 completed teaching sessions and a 4.5+ rating");
        }

        Skill skill = skillRepository.findByIdWithOwner(req.getSkillId())
                .orElseThrow(() -> new IllegalArgumentException("Skill not found"));
        if (!skill.getOwner().getId().equals(teacher.getId()) || skill.getIntent() != Skill.SkillIntent.TEACH) {
            throw new IllegalArgumentException("You can only host a group class for your own TEACH skill");
        }

        int max = Math.min(req.getMaxLearners() != null ? req.getMaxLearners() : MAX_LEARNERS_CAP, MAX_LEARNERS_CAP);
        int dur = req.getDurationMinutes() != null ? req.getDurationMinutes() : 60;

        GroupClass saved = classRepository.save(GroupClass.builder()
                .teacher(teacher)
                .skill(skill)
                .title(req.getTitle().trim())
                .description(req.getDescription())
                .scheduledAt(req.getScheduledAt())
                .durationMinutes(dur)
                .meetingLink(req.getMeetingLink() != null && !req.getMeetingLink().isBlank()
                        ? req.getMeetingLink().trim() : null)
                .maxLearners(max)
                .status(GroupClass.GroupClassStatus.OPEN)
                .build());

        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(saved));
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<List<ClassResponse>> listClasses() {
        return ResponseEntity.ok(classRepository.findAllWithDetails().stream()
                .map(this::toResponse)
                .toList());
    }

    @PostMapping("/{id}/enroll")
    @Transactional
    public ResponseEntity<ClassResponse> enroll(
            @PathVariable Long id,
            @RequestBody(required = false) EnrollRequest req,
            @AuthenticationPrincipal UserDetails userDetails) {

        User learner = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        GroupClass gc = classRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new IllegalArgumentException("Group class not found"));

        if (gc.getTeacher().getId().equals(learner.getId())) {
            throw new IllegalArgumentException("Teacher cannot enroll as a learner in their own class");
        }
        if (gc.getStatus() != GroupClass.GroupClassStatus.OPEN) {
            throw new IllegalStateException("Group class is not open for enrollment");
        }
        if (enrollmentRepository.existsByGroupClassIdAndLearnerId(id, learner.getId())) {
            throw new IllegalStateException("You are already enrolled in this class");
        }

        long current = enrollmentRepository.countByGroupClassId(id);
        if (current >= gc.getMaxLearners()) {
            throw new IllegalStateException("Group class is full (max " + gc.getMaxLearners() + " learners)");
        }

        boolean priority = req != null && Boolean.TRUE.equals(req.getPriority());
        if (priority) {
            walletService.applyChange(
                    learner.getId(),
                    CreditLedgerEntry.TxType.PRIORITY_FEE,
                    -PRIORITY_FEE, 0,
                    CreditLedgerEntry.ReferenceType.SESSION, id,
                    "gc-priority:" + id + ":" + learner.getId(),
                    "Priority booking fee for group class #" + id
            );
        }

        enrollmentRepository.save(GroupClassEnrollment.builder()
                .groupClass(gc)
                .learner(learner)
                .priority(priority)
                .build());

        if (current + 1 >= gc.getMaxLearners()) {
            gc.setStatus(GroupClass.GroupClassStatus.FULL);
            classRepository.save(gc);
        }

        notificationService.notify(
                gc.getTeacher(),
                "GROUP_ENROLL",
                "New learner enrolled",
                learner.getUsername() + " joined \"" + gc.getTitle() + "\""
        );

        return ResponseEntity.ok(toResponse(gc));
    }

    private ClassResponse toResponse(GroupClass g) {
        return ClassResponse.builder()
                .id(g.getId())
                .teacherId(g.getTeacher().getId())
                .teacherUsername(g.getTeacher().getUsername())
                .skillId(g.getSkill().getId())
                .skillName(g.getSkill().getDisplayName() != null ? g.getSkill().getDisplayName() : g.getSkill().getName())
                .title(g.getTitle())
                .description(g.getDescription())
                .scheduledAt(g.getScheduledAt())
                .durationMinutes(g.getDurationMinutes())
                .meetingLink(g.getMeetingLink())
                .maxLearners(g.getMaxLearners())
                .enrolledCount(enrollmentRepository.countByGroupClassId(g.getId()))
                .status(g.getStatus())
                .createdAt(g.getCreatedAt())
                .build();
    }
}
