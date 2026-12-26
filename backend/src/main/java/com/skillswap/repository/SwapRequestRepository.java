package com.skillswap.repository;

import com.skillswap.entity.SwapRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SwapRequestRepository extends JpaRepository<SwapRequest, Long> {

    boolean existsBySenderIdAndReceiverIdAndOfferedSkillIdAndRequestedSkillIdAndStatus(
            Long senderId,
            Long receiverId,
            Long offeredSkillId,
            Long requestedSkillId,
            SwapRequest.SwapStatus status
    );

    @Query("""
            SELECT sr FROM SwapRequest sr
            JOIN FETCH sr.sender
            JOIN FETCH sr.receiver
            JOIN FETCH sr.offeredSkill
            JOIN FETCH sr.requestedSkill
            WHERE sr.id = :id
            """)
    Optional<SwapRequest> findByIdWithDetails(@Param("id") Long id);

    @Query("""
            SELECT sr FROM SwapRequest sr
            JOIN FETCH sr.sender
            JOIN FETCH sr.receiver
            JOIN FETCH sr.offeredSkill
            JOIN FETCH sr.requestedSkill
            WHERE sr.sender.id = :userId OR sr.receiver.id = :userId
            ORDER BY sr.createdAt DESC
            """)
    List<SwapRequest> findByParticipantWithDetails(@Param("userId") Long userId);

    List<SwapRequest> findBySenderId(Long senderId);

    List<SwapRequest> findByReceiverId(Long receiverId);

    List<SwapRequest> findByStatus(SwapRequest.SwapStatus status);
}
