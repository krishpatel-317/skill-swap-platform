package com.skillswap.service;

import com.skillswap.dto.SessionDTO;
import com.skillswap.entity.*;
import com.skillswap.entity.CreditLedgerEntry.ReferenceType;
import com.skillswap.entity.CreditLedgerEntry.TxType;
import com.skillswap.entity.LearningSession.SessionStatus;
import com.skillswap.entity.LearningSession.SessionType;
import com.skillswap.entity.SessionDispute.DisputeResolution;
import com.skillswap.entity.SessionDispute.DisputeStatus;
import com.skillswap.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Manages the entire session lifecycle, strict state machine, and credit escrow:
 *
 * State machine:
 *   REQUESTED -> ACCEPTED | CANCELLED
 *   ACCEPTED  -> COMPLETED | CANCELLED | DISPUTED
 *   DISPUTED  -> COMPLETED | CANCELLED (ADMIN only)
 *   COMPLETED / CANCELLED -> terminal (no further changes!)
 *
 * Credit rules:
 *   - DIRECT_SWAP & CIRCLE: fee = 0.
 *   - ONE_WAY: fee = 2 if learner has NEVER completed a session as teacher, else 1.
 *   - Deposit: 1 credit locked by EACH participant (learner locks on REQUEST, teacher locks on ACCEPT).
 *   - Completion: both confirm OR 48h after scheduled end time with no dispute.
 *   - Early cancel (12+ hours before start): everything refunded.
 *   - Late cancel (< 12h): cancelling person's 1 deposit goes to the other, fee refunded.
 *   - Dispute: stays locked until ADMIN resolves.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SessionService {

    public static final int DEPOSIT_CREDITS = 1;
    public static final int EARLY_CANCEL_HOURS = 12;
    public static final int AUTO_COMPLETE_HOURS = 48;

    private final LearningSessionRepository sessionRepository;
    private final SessionConfirmationRepository confirmationRepository;
    private final SessionDisputeRepository disputeRepository;
    private final SkillRepository skillRepository;
    private final SwapRequestRepository swapRequestRepository;
    private final CircleRepository circleRepository;
    private final UserRepository userRepository;
    private final WalletService walletService;

    @Transactional
    public LearningSession createSession(String learnerUsername, SessionDTO.CreateRequest req) {
        User learner = userRepository.findByUsername(learnerUsername)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + learnerUsername));

        Skill skill = skillRepository.findByIdWithOwner(req.getSkillId())
                .orElseThrow(() -> new IllegalArgumentException("Skill not found: " + req.getSkillId()));

        if (skill.getIntent() != Skill.SkillIntent.TEACH || !skill.isActive()) {
            throw new IllegalArgumentException("Sessions can only be requested for an active TEACH skill");
        }

        User teacher = skill.getOwner();
        if (teacher.getId().equals(learner.getId())) {
            throw new IllegalArgumentException("You cannot book a session with yourself");
        }

        if (req.getScheduledAt().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Session must be scheduled in the future");
        }

        if (req.getGoals() == null || req.getGoals().size() < 2 || req.getGoals().size() > 3) {
            throw new IllegalArgumentException("Every session must have 2 to 3 goals");
        }

        SwapRequest swapRequest = null;
        Circle circle = null;

        if (req.getSessionType() == SessionType.DIRECT_SWAP) {
            if (req.getSwapRequestId() == null) {
                throw new IllegalArgumentException("swapRequestId is required for DIRECT_SWAP sessions");
            }
            swapRequest = swapRequestRepository.findByIdWithDetails(req.getSwapRequestId())
                    .orElseThrow(() -> new IllegalArgumentException("Swap request not found"));
            if (swapRequest.getStatus() != SwapRequest.SwapStatus.ACCEPTED) {
                throw new IllegalStateException("Swap request must be ACCEPTED before scheduling a session");
            }
            boolean validPair = isPair(swapRequest.getSender(), swapRequest.getReceiver(), teacher, learner);
            if (!validPair) {
                throw new AccessDeniedException("Users do not match the swap request participants");
            }
        } else if (req.getSessionType() == SessionType.CIRCLE) {
            if (req.getCircleId() == null) {
                throw new IllegalArgumentException("circleId is required for CIRCLE sessions");
            }
            circle = circleRepository.findByIdWithDetails(req.getCircleId())
                    .orElseThrow(() -> new IllegalArgumentException("Circle not found"));
            if (circle.getStatus() != Circle.CircleStatus.ACTIVE) {
                throw new IllegalStateException("Circle must be ACTIVE (all 3 accepted) before scheduling sessions");
            }
            boolean matchesLeg = circle.getMembers().stream().anyMatch(m ->
                    m.getUser().getId().equals(teacher.getId())
                            && m.getTeachesUser().getId().equals(learner.getId())
                            && m.getTeachSkill().getId().equals(skill.getId()));
            if (!matchesLeg) {
                throw new IllegalArgumentException("Session does not match an active leg of this circle");
            }
        }

        // Fee rule: swaps & circles = 0; one-way = 2 if learner never taught, else 1
        int fee = 0;
        if (req.getSessionType() == SessionType.ONE_WAY) {
            fee = learner.getCompletedTeachCount() == 0 ? 2 : 1;
        }

        int durationMinutes = req.getDurationMinutes() != null ? req.getDurationMinutes() : 60;

        LearningSession session = LearningSession.builder()
                .sessionType(req.getSessionType())
                .swapRequest(swapRequest)
                .circle(circle)
                .skill(skill)
                .teacher(teacher)
                .learner(learner)
                .scheduledAt(req.getScheduledAt())
                .durationMinutes(durationMinutes)
                .meetingLink(req.getMeetingLink() != null && !req.getMeetingLink().isBlank()
                        ? req.getMeetingLink().trim() : null)
                .status(SessionStatus.REQUESTED)
                .feeAmount(fee)
                .depositPerUser(DEPOSIT_CREDITS)
                .learnerLocked(false)
                .teacherLocked(false)
                .build();

        for (int i = 0; i < req.getGoals().size(); i++) {
            session.getGoals().add(SessionGoal.builder()
                    .session(session)
                    .goalText(req.getGoals().get(i).trim())
                    .done(false)
                    .sortOrder(i + 1)
                    .build());
        }

        LearningSession saved = sessionRepository.save(session);

        // Lock learner's fee + 1 deposit immediately (prevents booking without enough credits)
        if (fee > 0) {
            walletService.lockCredits(
                    learner.getId(), fee, TxType.FEE_LOCK,
                    ReferenceType.SESSION, saved.getId(),
                    "session:" + saved.getId() + ":learner-fee-lock",
                    "Session fee locked for session #" + saved.getId()
            );
        }
        walletService.lockCredits(
                learner.getId(), DEPOSIT_CREDITS, TxType.DEPOSIT_LOCK,
                ReferenceType.SESSION, saved.getId(),
                "session:" + saved.getId() + ":learner-deposit-lock",
                "Learner deposit locked for session #" + saved.getId()
        );
        saved.setLearnerLocked(true);
        sessionRepository.save(saved);

        return sessionRepository.findByIdWithDetails(saved.getId()).orElseThrow();
    }

    @Transactional
    public LearningSession updateMeetingLink(Long sessionId, String username, String meetingLink) {
        LearningSession session = getSessionForParticipant(sessionId, username);
        if (session.getStatus() != SessionStatus.REQUESTED && session.getStatus() != SessionStatus.ACCEPTED) {
            throw new IllegalStateException("Meeting link can only be updated for active sessions");
        }
        String trimmed = meetingLink == null ? "" : meetingLink.trim();
        session.setMeetingLink(trimmed.isEmpty() ? null : trimmed);
        sessionRepository.save(session);
        return sessionRepository.findByIdWithDetails(sessionId).orElseThrow();
    }

    @Transactional
    public LearningSession acceptSession(Long sessionId, String teacherUsername) {
        LearningSession session = getSessionForParticipant(sessionId, teacherUsername);

        if (!session.getTeacher().getUsername().equals(teacherUsername)) {
            throw new AccessDeniedException("Only the teacher can accept this session");
        }
        if (session.getStatus() != SessionStatus.REQUESTED) {
            throw new IllegalStateException("Cannot accept a session in status " + session.getStatus());
        }

        // Lock teacher's 1 deposit credit
        walletService.lockCredits(
                session.getTeacher().getId(), DEPOSIT_CREDITS, TxType.DEPOSIT_LOCK,
                ReferenceType.SESSION, session.getId(),
                "session:" + session.getId() + ":teacher-deposit-lock",
                "Teacher deposit locked for session #" + session.getId()
        );

        session.setTeacherLocked(true);
        session.setStatus(SessionStatus.ACCEPTED);
        session.setAutoCompleteAt(
                session.getScheduledAt()
                        .plusMinutes(session.getDurationMinutes())
                        .plusHours(AUTO_COMPLETE_HOURS)
        );
        sessionRepository.save(session);

        return sessionRepository.findByIdWithDetails(sessionId).orElseThrow();
    }

    @Transactional
    public LearningSession confirmCompletion(Long sessionId, String username) {
        LearningSession session = getSessionForParticipant(sessionId, username);

        if (session.getStatus() != SessionStatus.ACCEPTED) {
            throw new IllegalStateException("Only ACCEPTED sessions can be confirmed");
        }

        User user = session.getTeacher().getUsername().equals(username)
                ? session.getTeacher() : session.getLearner();

        if (!confirmationRepository.existsBySessionIdAndUserId(sessionId, user.getId())) {
            confirmationRepository.save(SessionConfirmation.builder()
                    .session(session)
                    .user(user)
                    .build());
        }

        long confirmCount = confirmationRepository.countBySessionId(sessionId);
        if (confirmCount >= 2) {
            settleCompletedSession(session, "session:" + sessionId + ":complete");
        }

        return sessionRepository.findByIdWithDetails(sessionId).orElseThrow();
    }

    @Transactional
    public LearningSession cancelSession(Long sessionId, String username, String reason) {
        LearningSession session = getSessionForParticipant(sessionId, username);

        if (session.getStatus() != SessionStatus.REQUESTED && session.getStatus() != SessionStatus.ACCEPTED) {
            throw new IllegalStateException("Cannot cancel a session in status " + session.getStatus());
        }

        User canceller = session.getTeacher().getUsername().equals(username)
                ? session.getTeacher() : session.getLearner();
        User other = canceller.getId().equals(session.getTeacher().getId())
                ? session.getLearner() : session.getTeacher();

        session.setCancelledBy(canceller);
        session.setCancelReason(reason != null ? reason.trim() : null);

        if (session.getStatus() == SessionStatus.REQUESTED) {
            // Only learner had credits locked -> refund everything
            refundLearnerAll(session, "session:" + sessionId + ":cancel-req");
        } else {
            boolean isEarly = Duration.between(LocalDateTime.now(), session.getScheduledAt()).toMinutes()
                    >= EARLY_CANCEL_HOURS * 60L;

            if (isEarly) {
                refundBothAll(session, "session:" + sessionId + ":early-cancel");
            } else {
                // Late cancel: canceller's deposit goes to the OTHER user; fee is refunded to learner
                penalizeParticipant(session, canceller, other, "session:" + sessionId + ":late-cancel");
            }
        }

        session.setStatus(SessionStatus.CANCELLED);
        session.setLearnerLocked(false);
        session.setTeacherLocked(false);
        sessionRepository.save(session);

        return sessionRepository.findByIdWithDetails(sessionId).orElseThrow();
    }

    @Transactional
    public SessionDispute raiseDispute(Long sessionId, String username, String reason) {
        LearningSession session = getSessionForParticipant(sessionId, username);

        if (session.getStatus() != SessionStatus.ACCEPTED) {
            throw new IllegalStateException("Only ACCEPTED sessions can be disputed");
        }
        if (disputeRepository.existsBySessionId(sessionId)) {
            throw new IllegalStateException("A dispute already exists for this session");
        }

        User raiser = session.getTeacher().getUsername().equals(username)
                ? session.getTeacher() : session.getLearner();

        session.setStatus(SessionStatus.DISPUTED);
        sessionRepository.save(session);

        SessionDispute dispute = disputeRepository.save(SessionDispute.builder()
                .session(session)
                .raisedBy(raiser)
                .reason(reason.trim())
                .status(DisputeStatus.OPEN)
                .build());

        return disputeRepository.findByIdWithDetails(dispute.getId()).orElseThrow();
    }

    @Transactional
    public SessionDispute resolveDispute(Long disputeId,
                                         String adminUsername,
                                         DisputeResolution resolution,
                                         String adminNotes) {
        User admin = userRepository.findByUsername(adminUsername)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + adminUsername));
        if (admin.getRole() != User.Role.ADMIN) {
            throw new AccessDeniedException("Only admins can resolve disputes");
        }

        SessionDispute dispute = disputeRepository.findByIdWithDetails(disputeId)
                .orElseThrow(() -> new IllegalArgumentException("Dispute not found: " + disputeId));

        if (dispute.getStatus() != DisputeStatus.OPEN) {
            throw new IllegalStateException("Dispute is already resolved");
        }

        LearningSession session = dispute.getSession();
        String baseKey = "session:" + session.getId() + ":dispute:" + disputeId;

        switch (resolution) {
            case COMPLETE_NORMAL -> settleCompletedSession(session, baseKey);
            case REFUND_ALL -> {
                refundBothAll(session, baseKey);
                session.setStatus(SessionStatus.CANCELLED);
                session.setLearnerLocked(false);
                session.setTeacherLocked(false);
                sessionRepository.save(session);
            }
            case PENALIZE_TEACHER -> {
                penalizeParticipant(session, session.getTeacher(), session.getLearner(), baseKey);
                session.setStatus(SessionStatus.CANCELLED);
                session.setLearnerLocked(false);
                session.setTeacherLocked(false);
                sessionRepository.save(session);
            }
            case PENALIZE_LEARNER -> {
                penalizeParticipant(session, session.getLearner(), session.getTeacher(), baseKey);
                session.setStatus(SessionStatus.CANCELLED);
                session.setLearnerLocked(false);
                session.setTeacherLocked(false);
                sessionRepository.save(session);
            }
        }

        dispute.setStatus(DisputeStatus.RESOLVED);
        dispute.setResolution(resolution);
        dispute.setAdmin(admin);
        dispute.setAdminNotes(adminNotes != null ? adminNotes.trim() : null);
        dispute.setResolvedAt(LocalDateTime.now());
        disputeRepository.save(dispute);

        return disputeRepository.findByIdWithDetails(disputeId).orElseThrow();
    }

    /**
     * Automatically completes ACCEPTED sessions whose 48h window elapsed with no dispute.
     */
    @Transactional
    public int autoCompleteDueSessions() {
        List<LearningSession> due = sessionRepository.findDueForAutoComplete(LocalDateTime.now());
        int count = 0;
        for (LearningSession s : due) {
            if (!disputeRepository.existsBySessionId(s.getId())) {
                settleCompletedSession(s, "session:" + s.getId() + ":auto-complete");
                count++;
                log.info("Auto-completed session #{} after 48h window", s.getId());
            }
        }
        return count;
    }

    @Transactional
    public LearningSession toggleGoal(Long sessionId, Long goalId, String username) {
        LearningSession session = getSessionForParticipant(sessionId, username);
        SessionGoal goal = session.getGoals().stream()
                .filter(g -> g.getId().equals(goalId))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Goal not found in this session"));
        goal.setDone(!goal.isDone());
        sessionRepository.save(session);
        return sessionRepository.findByIdWithDetails(sessionId).orElseThrow();
    }

    /**
     * STRICT participant-only access: only teacher or learner (strangers & ADMIN get 403).
     */
    @Transactional(readOnly = true)
    public LearningSession getSessionForParticipant(Long sessionId, String username) {
        LearningSession session = sessionRepository.findByIdWithDetails(sessionId)
                .orElseThrow(() -> new IllegalArgumentException("Session not found with ID: " + sessionId));

        boolean isTeacher = session.getTeacher().getUsername().equals(username);
        boolean isLearner = session.getLearner().getUsername().equals(username);
        if (!isTeacher && !isLearner) {
            throw new AccessDeniedException("Only participants of this session can view it");
        }
        return session;
    }

    @Transactional(readOnly = true)
    public List<LearningSession> getMySessions(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));
        return sessionRepository.findByParticipantWithDetails(user.getId());
    }

    @Transactional(readOnly = true)
    public long getConfirmationCount(Long sessionId) {
        return confirmationRepository.countBySessionId(sessionId);
    }

    @Transactional(readOnly = true)
    public List<SessionDispute> listDisputes(DisputeStatus status) {
        return disputeRepository.findByStatusWithDetails(status != null ? status : DisputeStatus.OPEN);
    }

    // --- Internal atomic escrow helpers ---

    private void settleCompletedSession(LearningSession session, String baseKey) {
        Long teacherId = session.getTeacher().getId();
        Long learnerId = session.getLearner().getId();
        walletService.lockWalletsInOrder(teacherId, learnerId);

        if (session.isLearnerLocked() && session.getFeeAmount() > 0) {
            walletService.transferLockedToAvailable(
                    learnerId, teacherId, session.getFeeAmount(),
                    TxType.FEE_RELEASE_TO_TEACHER, TxType.FEE_RELEASE_TO_TEACHER,
                    ReferenceType.SESSION, session.getId(),
                    baseKey + ":fee",
                    "Teaching fee paid for session #" + session.getId()
            );
        }
        if (session.isLearnerLocked()) {
            walletService.refundLockedCredits(
                    learnerId, session.getDepositPerUser(), TxType.DEPOSIT_REFUND,
                    ReferenceType.SESSION, session.getId(),
                    baseKey + ":learner-deposit-refund",
                    "Learner deposit refunded for completed session #" + session.getId()
            );
        }
        if (session.isTeacherLocked()) {
            walletService.refundLockedCredits(
                    teacherId, session.getDepositPerUser(), TxType.DEPOSIT_REFUND,
                    ReferenceType.SESSION, session.getId(),
                    baseKey + ":teacher-deposit-refund",
                    "Teacher deposit refunded for completed session #" + session.getId()
            );
        }

        User teacher = session.getTeacher();
        teacher.setCompletedTeachCount(teacher.getCompletedTeachCount() + 1);
        userRepository.save(teacher);

        walletService.recordTeachingMilestoneAndMaybeReward(teacherId, learnerId, session.getId());

        session.setStatus(SessionStatus.COMPLETED);
        session.setLearnerLocked(false);
        session.setTeacherLocked(false);
        session.setCompletedAt(LocalDateTime.now());
        sessionRepository.save(session);
    }

    private void refundLearnerAll(LearningSession session, String baseKey) {
        if (!session.isLearnerLocked()) {
            return;
        }
        Long learnerId = session.getLearner().getId();
        if (session.getFeeAmount() > 0) {
            walletService.refundLockedCredits(
                    learnerId, session.getFeeAmount(), TxType.FEE_REFUND,
                    ReferenceType.SESSION, session.getId(),
                    baseKey + ":learner-fee-refund",
                    "Fee refunded for cancelled session #" + session.getId()
            );
        }
        walletService.refundLockedCredits(
                learnerId, session.getDepositPerUser(), TxType.DEPOSIT_REFUND,
                ReferenceType.SESSION, session.getId(),
                baseKey + ":learner-deposit-refund",
                "Deposit refunded for cancelled session #" + session.getId()
        );
    }

    private void refundBothAll(LearningSession session, String baseKey) {
        walletService.lockWalletsInOrder(session.getTeacher().getId(), session.getLearner().getId());
        refundLearnerAll(session, baseKey);
        if (session.isTeacherLocked()) {
            walletService.refundLockedCredits(
                    session.getTeacher().getId(), session.getDepositPerUser(), TxType.DEPOSIT_REFUND,
                    ReferenceType.SESSION, session.getId(),
                    baseKey + ":teacher-deposit-refund",
                    "Deposit refunded for cancelled session #" + session.getId()
            );
        }
    }

    private void penalizeParticipant(LearningSession session, User atFault, User other, String baseKey) {
        walletService.lockWalletsInOrder(session.getTeacher().getId(), session.getLearner().getId());

        // Fee is ALWAYS refunded to learner even on late cancel / no-show
        if (session.isLearnerLocked() && session.getFeeAmount() > 0) {
            walletService.refundLockedCredits(
                    session.getLearner().getId(), session.getFeeAmount(), TxType.FEE_REFUND,
                    ReferenceType.SESSION, session.getId(),
                    baseKey + ":learner-fee-refund",
                    "Fee refunded for cancelled session #" + session.getId()
            );
        }

        // At-fault person's deposit goes to the OTHER person
        walletService.transferLockedToAvailable(
                atFault.getId(), other.getId(), session.getDepositPerUser(),
                TxType.DEPOSIT_FORFEIT_OUT, TxType.DEPOSIT_FORFEIT_IN,
                ReferenceType.SESSION, session.getId(),
                baseKey + ":forfeit",
                "Deposit forfeited to " + other.getUsername() + " for session #" + session.getId()
        );

        // Innocent participant gets their own deposit back
        walletService.refundLockedCredits(
                other.getId(), session.getDepositPerUser(), TxType.DEPOSIT_REFUND,
                ReferenceType.SESSION, session.getId(),
                baseKey + ":other-deposit-refund",
                "Deposit refunded for session #" + session.getId()
        );
    }

    private boolean isPair(User u1, User u2, User a, User b) {
        return (u1.getId().equals(a.getId()) && u2.getId().equals(b.getId()))
                || (u1.getId().equals(b.getId()) && u2.getId().equals(a.getId()));
    }
}
