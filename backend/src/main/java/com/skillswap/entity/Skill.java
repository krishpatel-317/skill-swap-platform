package com.skillswap.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "skills",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_skills_owner_name_intent",
                columnNames = {"user_id", "name", "intent"}
        )
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Skill {

    public enum SkillLevel {
        BEGINNER, INTERMEDIATE, EXPERT
    }

    public enum SkillIntent {
        TEACH, LEARN
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Lowercase normalized name used for duplicate prevention and search. */
    @NotBlank(message = "Skill name is required")
    @Column(nullable = false, length = 120)
    private String name;

    /** Original user-friendly label (e.g. "React.js"). */
    @Column(name = "display_name", length = 120)
    private String displayName;

    @Column(length = 80)
    private String category;

    @Column(length = 500)
    private String description;

    @NotNull(message = "Skill level is required")
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SkillLevel level;

    @NotNull(message = "Skill intent is required")
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    @Builder.Default
    private SkillIntent intent = SkillIntent.TEACH;

    @Column(nullable = false)
    @Builder.Default
    private boolean active = true;

    @Column(name = "created_at", updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User owner;

    @OneToMany(mappedBy = "skill", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<SkillProofLink> proofLinks = new ArrayList<>();

    @OneToMany(mappedBy = "offeredSkill", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<SwapRequest> offeredInRequests = new ArrayList<>();

    @OneToMany(mappedBy = "requestedSkill", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<SwapRequest> requestedInRequests = new ArrayList<>();
}
