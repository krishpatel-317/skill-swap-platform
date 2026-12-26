package com.skillswap.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "circle_members",
        uniqueConstraints = {
                @UniqueConstraint(name = "uq_circle_user", columnNames = {"circle_id", "user_id"}),
                @UniqueConstraint(name = "uq_circle_pos", columnNames = {"circle_id", "position"})
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CircleMember {

    public enum MemberStatus {
        PENDING, ACCEPTED, DECLINED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "circle_id", nullable = false)
    private Circle circle;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    /** 1, 2, or 3 — ordered cycle 1 -> 2 -> 3 -> 1. */
    @Column(nullable = false)
    private int position;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "teaches_user_id", nullable = false)
    private User teachesUser;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "teach_skill_id", nullable = false)
    private Skill teachSkill;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private MemberStatus status = MemberStatus.PENDING;

    @Column(name = "responded_at")
    private LocalDateTime respondedAt;
}
