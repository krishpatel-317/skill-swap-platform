package com.skillswap.entity;

import lombok.*;

import java.io.Serializable;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode
public class TeachingMilestoneId implements Serializable {
    private Long teacherId;
    private Long learnerId;
}
