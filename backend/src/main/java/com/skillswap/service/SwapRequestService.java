package com.skillswap.service;

import com.skillswap.entity.Skill;
import com.skillswap.entity.SwapRequest;
import com.skillswap.entity.User;
import com.skillswap.repository.SkillRepository;
import com.skillswap.repository.SwapRequestRepository;
import com.skillswap.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SwapRequestService {

    private final SwapRequestRepository swapRequestRepository;
    private final UserRepository userRepository;
    private final SkillRepository skillRepository;

    /**
     * SECURITY FIX: Sender always comes from the authenticated username, never from request body.
     */
    @Transactional
    public SwapRequest createSwapRequest(String senderUsername,
                                         Long receiverId,
                                         Long offeredSkillId,
                                         Long requestedSkillId,
                                         String message) {

        User sender = userRepository.findByUsername(senderUsername)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found: " + senderUsername));
        User receiver = getUserById(receiverId);

        if (sender.getId().equals(receiver.getId())) {
            throw new IllegalArgumentException(
                    "Sender and receiver cannot be the same user");
        }

        Skill offeredSkill = getSkillById(offeredSkillId);
        Skill requestedSkill = getSkillById(requestedSkillId);

        if (!offeredSkill.getOwner().getId().equals(sender.getId())) {
            throw new IllegalArgumentException(
                    "Offered skill does not belong to sender");
        }

        if (!requestedSkill.getOwner().getId().equals(receiver.getId())) {
            throw new IllegalArgumentException(
                    "Requested skill does not belong to receiver");
        }

        if (swapRequestRepository
                .existsBySenderIdAndReceiverIdAndOfferedSkillIdAndRequestedSkillIdAndStatus(
                        sender.getId(),
                        receiver.getId(),
                        offeredSkillId,
                        requestedSkillId,
                        SwapRequest.SwapStatus.PENDING)) {
            throw new IllegalStateException(
                    "Duplicate pending swap request already exists");
        }

        SwapRequest request = SwapRequest.builder()
                .sender(sender)
                .receiver(receiver)
                .offeredSkill(offeredSkill)
                .requestedSkill(requestedSkill)
                .message(message)
                .status(SwapRequest.SwapStatus.PENDING)
                .build();

        return swapRequestRepository.save(request);
    }

    @Transactional
    public SwapRequest acceptRequest(Long requestId, String requesterUsername) {
        SwapRequest request = getPendingRequestAndValidateReceiver(
                requestId, requesterUsername);

        request.setStatus(SwapRequest.SwapStatus.ACCEPTED);
        request.setUpdatedAt(LocalDateTime.now());

        return swapRequestRepository.save(request);
    }

    @Transactional
    public SwapRequest rejectRequest(Long requestId, String requesterUsername) {
        SwapRequest request = getPendingRequestAndValidateReceiver(
                requestId, requesterUsername);

        request.setStatus(SwapRequest.SwapStatus.REJECTED);
        request.setUpdatedAt(LocalDateTime.now());

        return swapRequestRepository.save(request);
    }

    /**
     * SECURITY FIX: STRICT participant-only access — ONLY sender or receiver can view.
     * (Even ADMIN cannot read private swap requests via this endpoint.)
     */
    @Transactional(readOnly = true)
    public SwapRequest getSwapRequestById(Long requestId, String requesterUsername) {
        SwapRequest request = swapRequestRepository.findByIdWithDetails(requestId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Swap request not found with ID: " + requestId));

        boolean isSender = request.getSender().getUsername().equals(requesterUsername);
        boolean isReceiver = request.getReceiver().getUsername().equals(requesterUsername);

        if (!isSender && !isReceiver) {
            throw new AccessDeniedException(
                    "Only participants of this swap request can view it");
        }

        return request;
    }

    @Transactional(readOnly = true)
    public List<SwapRequest> getMySwapRequests(String requesterUsername) {
        User user = userRepository.findByUsername(requesterUsername)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found: " + requesterUsername));

        return swapRequestRepository.findByParticipantWithDetails(user.getId());
    }

    private SwapRequest getPendingRequestAndValidateReceiver(
            Long requestId, String requesterUsername) {

        SwapRequest request = swapRequestRepository.findByIdWithDetails(requestId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Swap request not found with ID: " + requestId));

        if (!request.getReceiver().getUsername().equals(requesterUsername)) {
            throw new AccessDeniedException(
                    "Only the receiver can accept/reject this request");
        }

        if (request.getStatus() != SwapRequest.SwapStatus.PENDING) {
            throw new IllegalStateException(
                    "Swap request is not in PENDING state");
        }

        return request;
    }

    private User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found with ID: " + id));
    }

    private Skill getSkillById(Long id) {
        return skillRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Skill not found with ID: " + id));
    }
}
