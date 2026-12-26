package com.skillswap.repository;

import com.skillswap.entity.GroupClassEnrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface GroupClassEnrollmentRepository extends JpaRepository<GroupClassEnrollment, Long> {

    boolean existsByGroupClassIdAndLearnerId(Long classId, Long learnerId);

    long countByGroupClassId(Long classId);
}
