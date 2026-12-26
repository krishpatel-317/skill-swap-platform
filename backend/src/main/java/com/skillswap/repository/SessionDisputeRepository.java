package com.skillswap.repository;

import com.skillswap.entity.SessionDispute;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SessionDisputeRepository extends JpaRepository<SessionDispute, Long> {

    boolean existsBySessionId(Long sessionId);

    @Query("""
            SELECT d FROM SessionDispute d
            JOIN FETCH d.session s
            JOIN FETCH s.teacher
            JOIN FETCH s.learner
            JOIN FETCH s.skill
            JOIN FETCH d.raisedBy
            LEFT JOIN FETCH d.admin
            WHERE d.id = :id
            """)
    Optional<SessionDispute> findByIdWithDetails(@Param("id") Long id);

    @Query("""
            SELECT d FROM SessionDispute d
            JOIN FETCH d.session s
            JOIN FETCH s.teacher
            JOIN FETCH s.learner
            JOIN FETCH s.skill
            JOIN FETCH d.raisedBy
            LEFT JOIN FETCH d.admin
            WHERE d.status = :status
            ORDER BY d.createdAt ASC
            """)
    List<SessionDispute> findByStatusWithDetails(@Param("status") SessionDispute.DisputeStatus status);
}
