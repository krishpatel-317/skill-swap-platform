package com.skillswap.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "teaching_milestones")
@IdClass(TeachingMilestoneId.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TeachingMilestone {

    @Id
    @Column(name = "teacher_id")
    private Long teacherId;

    @Id
    @Column(name = "learner_id")
    private Long learnerId;

    @Column(name = "first_session_id")
    private Long firstSessionId;

    @Column(name = "counted_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime countedAt = LocalDateTime.now();
}
