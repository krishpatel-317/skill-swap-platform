package com.skillswap.controller;

import com.skillswap.dto.PassportDTO;
import com.skillswap.dto.SkillProofLinkDTO;
import com.skillswap.entity.Review;
import com.skillswap.entity.Skill;
import com.skillswap.entity.User;
import com.skillswap.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Public Skills Passport endpoint: shareable profile showing verified skills,
 * proof links, completed teaching stats, and ratings (NO email or wallet data!).
 */
@RestController
@RequestMapping("/passport")
@RequiredArgsConstructor
public class PassportController {

    private final UserRepository userRepository;
    private final SkillRepository skillRepository;
    private final SkillProofLinkRepository proofLinkRepository;
    private final ReviewRepository reviewRepository;
    private final TeachingMilestoneRepository milestoneRepository;

    @GetMapping("/{username}")
    @Transactional(readOnly = true)
    public ResponseEntity<PassportDTO.Response> getPublicPassport(@PathVariable String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("Passport not found for: " + username));

        if (!user.isPassportPublic()) {
            throw new AccessDeniedException("This Skills Passport is private");
        }

        List<Skill> skills = skillRepository.findByOwnerIdWithOwner(user.getId()).stream()
                .filter(Skill::isActive)
                .toList();

        List<PassportDTO.SkillCard> teachSkills = skills.stream()
                .filter(s -> s.getIntent() == Skill.SkillIntent.TEACH)
                .map(s -> toSkillCard(s, true))
                .toList();

        List<PassportDTO.SkillCard> learnSkills = skills.stream()
                .filter(s -> s.getIntent() == Skill.SkillIntent.LEARN)
                .map(s -> toSkillCard(s, false))
                .toList();

        List<Review> reviews = reviewRepository.findByRevieweeIdWithDetails(user.getId());
        List<PassportDTO.ReviewCard> recentReviews = reviews.stream()
                .limit(10)
                .map(r -> PassportDTO.ReviewCard.builder()
                        .reviewerUsername(r.getReviewer().getUsername())
                        .rating(r.getRating())
                        .comment(r.getComment())
                        .createdAt(r.getCreatedAt())
                        .build())
                .toList();

        long uniqueLearners = milestoneRepository.countByTeacherId(user.getId());

        return ResponseEntity.ok(PassportDTO.Response.builder()
                .username(user.getUsername())
                .displayName(user.getDisplayName() != null ? user.getDisplayName() : user.getUsername())
                .bio(user.getBio())
                .avatarUrl(user.getAvatarUrl())
                .timezone(user.getTimezone())
                .languages(user.getLanguages())
                .emailVerified(user.isEmailVerified())
                .avgRating(user.getAvgRating())
                .reviewCount(user.getReviewCount())
                .completedTeachCount(user.getCompletedTeachCount())
                .uniqueLearnersTaught(uniqueLearners)
                .memberSince(user.getCreatedAt())
                .teachSkills(teachSkills)
                .learnSkills(learnSkills)
                .recentReviews(recentReviews)
                .build());
    }

    private PassportDTO.SkillCard toSkillCard(Skill s, boolean includeProofs) {
        List<SkillProofLinkDTO.Response> proofs = includeProofs
                ? proofLinkRepository.findBySkillIdOrderByCreatedAtDesc(s.getId()).stream()
                        .map(SkillProofLinkDTO.Response::fromEntity)
                        .toList()
                : List.of();
        return PassportDTO.SkillCard.builder()
                .id(s.getId())
                .displayName(s.getDisplayName() != null ? s.getDisplayName() : s.getName())
                .category(s.getCategory())
                .description(s.getDescription())
                .level(s.getLevel())
                .proofLinks(proofs)
                .build();
    }
}
