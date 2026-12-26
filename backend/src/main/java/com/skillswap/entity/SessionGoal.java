package com.skillswap.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "session_goals")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SessionGoal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id", nullable = false)
    private LearningSession session;

    @Column(name = "goal_text", nullable = false, length = 255)
    private String goalText;

    @Column(name = "is_done", nullable = false)
    @Builder.Default
    private boolean done = false;

    @Column(name = "sort_order", nullable = false)
    @Builder.Default
    private int sortOrder = 1;
}
