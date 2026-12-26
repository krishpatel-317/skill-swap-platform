package com.skillswap.service;

import com.skillswap.dto.CircleDTO;
import com.skillswap.entity.Circle;
import com.skillswap.entity.CircleMember;
import com.skillswap.entity.Skill;
import com.skillswap.entity.User;
import com.skillswap.repository.CircleRepository;
import com.skillswap.repository.SkillRepository;
import com.skillswap.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class CircleService {

    private static final int CIRCLE_EXPIRY_HOURS = 48;

    private final CircleRepository circleRepository;
    private final UserRepository userRepository;
    private final SkillRepository skillRepository;

    /**
     * Proposes a 3-person circle (A->B, B->C, C->A).
     * Creator must be one of the 3 members and starts ACCEPTED.
     * The circle stays PROPOSED until ALL 3 members accept.
     */
    @Transactional
    public Circle proposeCircle(String creatorUsername, List<CircleDTO.LegRequest> legs) {
        if (legs == null || legs.size() != 3) {
            throw new IllegalArgumentException("A circle must have exactly 3 legs");
        }

        User creator = userRepository.findByUsername(creatorUsername)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + creatorUsername));

        // Verify 3 distinct teachers and 3 distinct learners forming one closed cycle A->B->C->A
        Map<Long, CircleDTO.LegRequest> legByTeacher = new HashMap<>();
        Set<Long> learners = new HashSet<>();

        for (CircleDTO.LegRequest leg : legs) {
            if (leg.getTeacherId().equals(leg.getLearnerId())) {
                throw new IllegalArgumentException("A user cannot teach themselves in a circle");
            }
            if (legByTeacher.put(leg.getTeacherId(), leg) != null) {
                throw new IllegalArgumentException("All 3 teachers in a circle must be distinct users");
            }
            if (!learners.add(leg.getLearnerId())) {
                throw new IllegalArgumentException("All 3 learners in a circle must be distinct users");
            }
        }

        if (!legByTeacher.keySet().equals(learners)) {
            throw new IllegalArgumentException("Legs must form a closed 3-person cycle (A->B, B->C, C->A)");
        }

        if (!legByTeacher.containsKey(creator.getId())) {
            throw new AccessDeniedException("You must be a participant to propose a circle");
        }

        // Order cycle starting from creator: pos 1 = creator -> pos 2 -> pos 3 -> creator
        List<CircleDTO.LegRequest> orderedLegs = new ArrayList<>(3);
        Long currentId = creator.getId();
        Set<Long> visited = new HashSet<>();
        for (int i = 0; i < 3; i++) {
            if (!visited.add(currentId)) {
                throw new IllegalArgumentException("Legs must form a single 3-person cycle (not smaller loops)");
            }
            CircleDTO.LegRequest leg = legByTeacher.get(currentId);
            orderedLegs.add(leg);
            currentId = leg.getLearnerId();
        }
        if (!currentId.equals(creator.getId())) {
            throw new IllegalArgumentException("Legs must form a closed 3-person cycle (A->B, B->C, C->A)");
        }

        LocalDateTime now = LocalDateTime.now();
        Circle circle = Circle.builder()
                .status(Circle.CircleStatus.PROPOSED)
                .createdBy(creator)
                .expiresAt(now.plusHours(CIRCLE_EXPIRY_HOURS))
                .createdAt(now)
                .build();

        for (int i = 0; i < 3; i++) {
            CircleDTO.LegRequest leg = orderedLegs.get(i);
            User teacher = userRepository.findById(leg.getTeacherId())
                    .orElseThrow(() -> new IllegalArgumentException("User not found: " + leg.getTeacherId()));
            User learner = userRepository.findById(leg.getLearnerId())
                    .orElseThrow(() -> new IllegalArgumentException("User not found: " + leg.getLearnerId()));
            Skill skill = skillRepository.findByIdWithOwner(leg.getTeachSkillId())
                    .orElseThrow(() -> new IllegalArgumentException("Skill not found: " + leg.getTeachSkillId()));

            if (!skill.getOwner().getId().equals(teacher.getId())) {
                throw new IllegalArgumentException(
                        "Skill " + skill.getId() + " does not belong to teacher " + teacher.getUsername());
            }
            if (skill.getIntent() != Skill.SkillIntent.TEACH || !skill.isActive()) {
                throw new IllegalArgumentException(
                        "Skill " + skill.getId() + " must be an active TEACH skill");
            }
            if (!skillRepository.existsByOwnerIdAndNameIgnoreCaseAndIntent(
                    learner.getId(), skill.getName(), Skill.SkillIntent.LEARN)) {
                throw new IllegalArgumentException(
                        learner.getUsername() + " does not have " + skill.getDisplayName() + " listed as LEARN");
            }

            boolean isCreator = teacher.getId().equals(creator.getId());
            circle.getMembers().add(CircleMember.builder()
                    .circle(circle)
                    .user(teacher)
                    .position(i + 1)
                    .teachesUser(learner)
                    .teachSkill(skill)
                    .status(isCreator ? CircleMember.MemberStatus.ACCEPTED : CircleMember.MemberStatus.PENDING)
                    .respondedAt(isCreator ? now : null)
                    .build());
        }

        Circle saved = circleRepository.save(circle);
        return circleRepository.findByIdWithDetails(saved.getId()).orElseThrow();
    }

    /**
     * STRICT participant-only access: only the 3 members can view a circle (strangers & ADMIN get 403).
     */
    @Transactional(readOnly = true)
    public Circle getCircleById(Long circleId, String requesterUsername) {
        Circle circle = circleRepository.findByIdWithDetails(circleId)
                .orElseThrow(() -> new IllegalArgumentException("Circle not found with ID: " + circleId));

        boolean isMember = circle.getMembers().stream()
                .anyMatch(m -> m.getUser().getUsername().equals(requesterUsername));
        if (!isMember) {
            throw new AccessDeniedException("Only participants of this circle can view it");
        }
        return circle;
    }

    @Transactional(readOnly = true)
    public List<Circle> getMyCircles(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));
        return circleRepository.findByMemberUserIdWithDetails(user.getId());
    }

    @Transactional
    public Circle acceptCircle(Long circleId, String username) {
        Circle circle = getCircleById(circleId, username);

        if (circle.getStatus() != Circle.CircleStatus.PROPOSED) {
            throw new IllegalStateException("Circle is not in PROPOSED state");
        }

        LocalDateTime now = LocalDateTime.now();
        if (now.isAfter(circle.getExpiresAt())) {
            throw new IllegalStateException("Circle proposal has expired");
        }

        CircleMember me = circle.getMembers().stream()
                .filter(m -> m.getUser().getUsername().equals(username))
                .findFirst()
                .orElseThrow(() -> new AccessDeniedException("Only participants can accept"));

        if (me.getStatus() == CircleMember.MemberStatus.ACCEPTED) {
            return circle;
        }

        me.setStatus(CircleMember.MemberStatus.ACCEPTED);
        me.setRespondedAt(now);

        // CRITICAL RULE: Circle becomes ACTIVE only when ALL THREE members have accepted!
        boolean allAccepted = circle.getMembers().stream()
                .allMatch(m -> m.getStatus() == CircleMember.MemberStatus.ACCEPTED);
        if (allAccepted) {
            circle.setStatus(Circle.CircleStatus.ACTIVE);
            circle.setActivatedAt(now);
        }

        circleRepository.save(circle);
        return circleRepository.findByIdWithDetails(circleId).orElseThrow();
    }

    @Transactional
    public Circle declineCircle(Long circleId, String username) {
        Circle circle = getCircleById(circleId, username);

        if (circle.getStatus() != Circle.CircleStatus.PROPOSED) {
            throw new IllegalStateException("Circle is not in PROPOSED state");
        }

        CircleMember me = circle.getMembers().stream()
                .filter(m -> m.getUser().getUsername().equals(username))
                .findFirst()
                .orElseThrow(() -> new AccessDeniedException("Only participants can decline"));

        me.setStatus(CircleMember.MemberStatus.DECLINED);
        me.setRespondedAt(LocalDateTime.now());
        circle.setStatus(Circle.CircleStatus.DECLINED);

        circleRepository.save(circle);
        return circleRepository.findByIdWithDetails(circleId).orElseThrow();
    }
}
