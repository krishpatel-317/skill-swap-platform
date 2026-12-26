package com.skillswap.repository;

import com.skillswap.entity.SkillProofLink;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SkillProofLinkRepository extends JpaRepository<SkillProofLink, Long> {

    List<SkillProofLink> findBySkillIdOrderByCreatedAtDesc(Long skillId);

    @Query("""
            SELECT p FROM SkillProofLink p
            JOIN FETCH p.skill s
            JOIN FETCH s.owner
            WHERE p.id = :id AND s.id = :skillId
            """)
    Optional<SkillProofLink> findByIdAndSkillIdWithOwner(
            @Param("id") Long id, @Param("skillId") Long skillId);
}
