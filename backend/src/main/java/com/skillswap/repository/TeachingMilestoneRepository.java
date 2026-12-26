package com.skillswap.repository;

import com.skillswap.entity.TeachingMilestone;
import com.skillswap.entity.TeachingMilestoneId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TeachingMilestoneRepository
        extends JpaRepository<TeachingMilestone, TeachingMilestoneId> {

    boolean existsByTeacherIdAndLearnerId(Long teacherId, Long learnerId);

    long countByTeacherId(Long teacherId);
}
