package com.skillswap.repository;

import com.skillswap.entity.SessionConfirmation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SessionConfirmationRepository extends JpaRepository<SessionConfirmation, Long> {

    boolean existsBySessionIdAndUserId(Long sessionId, Long userId);

    long countBySessionId(Long sessionId);

    List<SessionConfirmation> findBySessionId(Long sessionId);
}
