package com.skillswap.repository;

import com.skillswap.entity.LearningSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface LearningSessionRepository extends JpaRepository<LearningSession, Long> {

    @Query("""
            SELECT DISTINCT s FROM LearningSession s
            JOIN FETCH s.teacher
            JOIN FETCH s.learner
            JOIN FETCH s.skill
            LEFT JOIN FETCH s.goals
            WHERE s.id = :id
            """)
    Optional<LearningSession> findByIdWithDetails(@Param("id") Long id);

    @Query("""
            SELECT DISTINCT s FROM LearningSession s
            JOIN FETCH s.teacher
            JOIN FETCH s.learner
            JOIN FETCH s.skill
            LEFT JOIN FETCH s.goals
            WHERE (s.teacher.id = :userId OR s.learner.id = :userId)
            ORDER BY s.scheduledAt DESC
            """)
    List<LearningSession> findByParticipantWithDetails(@Param("userId") Long userId);

    @Query("""
            SELECT s FROM LearningSession s
            WHERE s.status = 'ACCEPTED'
              AND s.autoCompleteAt IS NOT NULL
              AND s.autoCompleteAt <= :now
            """)
    List<LearningSession> findDueForAutoComplete(@Param("now") LocalDateTime now);
}
