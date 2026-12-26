package com.skillswap.service;

import com.skillswap.entity.Skill;
import com.skillswap.entity.SkillProofLink;
import com.skillswap.entity.User;
import com.skillswap.repository.SkillProofLinkRepository;
import com.skillswap.repository.SkillRepository;
import com.skillswap.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class SkillService {

    private static final int MAX_PAGE_SIZE = 50;
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("createdAt", "name", "level", "category");

    private final SkillRepository skillRepository;
    private final SkillProofLinkRepository proofLinkRepository;
    private final UserRepository userRepository;

    @Transactional
    public Skill createSkill(Skill skill, String ownerUsername) {
        User owner = userRepository.findByUsername(ownerUsername)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found: " + ownerUsername));

        String displayName = skill.getName().trim();
        String normalizedName = displayName.toLowerCase();
        Skill.SkillIntent intent = skill.getIntent() != null ? skill.getIntent() : Skill.SkillIntent.TEACH;

        if (skillRepository.existsByOwnerIdAndNameIgnoreCaseAndIntent(owner.getId(), normalizedName, intent)) {
            throw new IllegalStateException(
                    "You already added this skill for " + intent.name());
        }

        skill.setName(normalizedName);
        skill.setDisplayName(displayName);
        skill.setCategory(normalizeOptional(skill.getCategory()));
        skill.setIntent(intent);
        skill.setActive(true);
        skill.setOwner(owner);

        return skillRepository.save(skill);
    }

    /**
     * Dynamic search + filter + pagination using JPA Specifications (100% SQL-injection safe).
     */
    @Transactional(readOnly = true)
    public Page<Skill> searchSkills(String query,
                                    Skill.SkillIntent intent,
                                    Skill.SkillLevel level,
                                    String category,
                                    Long ownerId,
                                    int page,
                                    int size,
                                    String sortBy,
                                    String sortDir) {

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        String safeSort = ALLOWED_SORT_FIELDS.contains(sortBy) ? sortBy : "createdAt";
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(direction, safeSort));

        Specification<Skill> spec = (root, cq, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isTrue(root.get("active")));

            if (query != null && !query.isBlank()) {
                String pattern = "%" + query.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("displayName"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("description"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("category"), "")), pattern)
                ));
            }
            if (intent != null) {
                predicates.add(cb.equal(root.get("intent"), intent));
            }
            if (level != null) {
                predicates.add(cb.equal(root.get("level"), level));
            }
            if (category != null && !category.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("category")), category.trim().toLowerCase()));
            }
            if (ownerId != null) {
                predicates.add(cb.equal(root.get("owner").get("id"), ownerId));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return skillRepository.findAll(spec, pageable);
    }

    @Transactional(readOnly = true)
    public List<Skill> getMySkills(String username) {
        User owner = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));
        return skillRepository.findByOwnerIdWithOwner(owner.getId());
    }

    @Transactional
    public Skill updateSkill(Long skillId, Skill updatedSkill, String requesterUsername) {
        Skill skill = skillRepository.findByIdWithOwner(skillId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Skill not found with ID: " + skillId));

        User requester = userRepository.findByUsername(requesterUsername)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found: " + requesterUsername));

        if (!skill.getOwner().getId().equals(requester.getId())) {
            throw new AccessDeniedException(
                    "You do not have permission to update this skill");
        }

        String displayName = updatedSkill.getName().trim();
        String normalizedName = displayName.toLowerCase();
        Skill.SkillIntent newIntent = updatedSkill.getIntent() != null
                ? updatedSkill.getIntent() : skill.getIntent();

        boolean keyChanged = !skill.getName().equalsIgnoreCase(normalizedName)
                || skill.getIntent() != newIntent;

        if (keyChanged && skillRepository.existsByOwnerIdAndNameIgnoreCaseAndIntent(
                skill.getOwner().getId(), normalizedName, newIntent)) {
            throw new IllegalStateException(
                    "You already added this skill for " + newIntent.name());
        }

        skill.setName(normalizedName);
        skill.setDisplayName(displayName);
        skill.setCategory(normalizeOptional(updatedSkill.getCategory()));
        skill.setDescription(updatedSkill.getDescription());
        skill.setLevel(updatedSkill.getLevel());
        skill.setIntent(newIntent);

        return skillRepository.save(skill);
    }

    @Transactional
    public void deleteSkill(Long skillId, String requesterUsername) {
        Skill skill = skillRepository.findByIdWithOwner(skillId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Skill not found with ID: " + skillId));

        User requester = userRepository.findByUsername(requesterUsername)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found: " + requesterUsername));

        if (!skill.getOwner().getId().equals(requester.getId())) {
            throw new AccessDeniedException(
                    "You do not have permission to delete this skill");
        }

        skillRepository.delete(skill);
    }

    // --- Skill Proof Links ---

    @Transactional
    public SkillProofLink addProofLink(Long skillId,
                                       String title,
                                       String url,
                                       SkillProofLink.ProofType proofType,
                                       String requesterUsername) {
        Skill skill = skillRepository.findByIdWithOwner(skillId)
                .orElseThrow(() -> new IllegalArgumentException("Skill not found with ID: " + skillId));

        if (!skill.getOwner().getUsername().equals(requesterUsername)) {
            throw new AccessDeniedException("Only the skill owner can add proof links");
        }

        SkillProofLink link = SkillProofLink.builder()
                .skill(skill)
                .title(title.trim())
                .url(url.trim())
                .proofType(proofType)
                .build();

        return proofLinkRepository.save(link);
    }

    @Transactional(readOnly = true)
    public List<SkillProofLink> getProofLinks(Long skillId) {
        if (!skillRepository.existsById(skillId)) {
            throw new IllegalArgumentException("Skill not found with ID: " + skillId);
        }
        return proofLinkRepository.findBySkillIdOrderByCreatedAtDesc(skillId);
    }

    @Transactional
    public void deleteProofLink(Long skillId, Long proofId, String requesterUsername) {
        SkillProofLink link = proofLinkRepository.findByIdAndSkillIdWithOwner(proofId, skillId)
                .orElseThrow(() -> new IllegalArgumentException("Proof link not found"));

        if (!link.getSkill().getOwner().getUsername().equals(requesterUsername)) {
            throw new AccessDeniedException("Only the skill owner can delete proof links");
        }

        proofLinkRepository.delete(link);
    }

    private String normalizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
