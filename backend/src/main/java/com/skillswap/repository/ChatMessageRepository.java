package com.skillswap.repository;

import com.skillswap.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    @Query("""
            SELECT m FROM ChatMessage m
            JOIN FETCH m.sender
            WHERE m.session.id = :sessionId
            ORDER BY m.createdAt ASC, m.id ASC
            """)
    List<ChatMessage> findBySessionIdWithSender(@Param("sessionId") Long sessionId);
}
