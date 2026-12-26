package com.skillswap.controller;

import com.skillswap.dto.PageResponse;
import com.skillswap.dto.SkillDTO;
import com.skillswap.dto.SkillProofLinkDTO;
import com.skillswap.entity.Skill;
import com.skillswap.entity.SkillProofLink;
import com.skillswap.service.SkillService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/skills")
@RequiredArgsConstructor
public class SkillController {

    private final SkillService skillService;

    @PostMapping
    public ResponseEntity<SkillDTO.Response> createSkill(
            @Valid @RequestBody SkillDTO.Request request,
            @AuthenticationPrincipal UserDetails userDetails) {

        Skill skill = Skill.builder()
                .name(request.getName())
                .category(request.getCategory())
                .description(request.getDescription())
                .level(request.getLevel())
                .intent(request.getIntent() != null ? request.getIntent() : Skill.SkillIntent.TEACH)
                .build();

        Skill saved = skillService.createSkill(skill, userDetails.getUsername());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(SkillDTO.Response.fromEntity(saved));
    }

    /**
     * Requires login (JWT). Supports search, intent/level/category/owner filters, sorting, and pagination.
     */
    @GetMapping
    public ResponseEntity<PageResponse<SkillDTO.Response>> searchSkills(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Skill.SkillIntent intent,
            @RequestParam(required = false) Skill.SkillLevel level,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Long ownerId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {

        Page<Skill> result = skillService.searchSkills(
                q, intent, level, category, ownerId, page, size, sortBy, sortDir);
        return ResponseEntity.ok(PageResponse.fromPage(result, SkillDTO.Response::fromEntity));
    }

    @GetMapping("/my")
    public ResponseEntity<List<SkillDTO.Response>> getMySkills(
            @AuthenticationPrincipal UserDetails userDetails) {
        List<SkillDTO.Response> skills = skillService.getMySkills(userDetails.getUsername())
                .stream()
                .map(SkillDTO.Response::fromEntity)
                .toList();
        return ResponseEntity.ok(skills);
    }

    @PutMapping("/{id}")
    public ResponseEntity<SkillDTO.Response> updateSkill(
            @PathVariable Long id,
            @Valid @RequestBody SkillDTO.Request request,
            @AuthenticationPrincipal UserDetails userDetails) {

        Skill skill = Skill.builder()
                .name(request.getName())
                .category(request.getCategory())
                .description(request.getDescription())
                .level(request.getLevel())
                .intent(request.getIntent())
                .build();

        Skill updated = skillService.updateSkill(id, skill, userDetails.getUsername());
        return ResponseEntity.ok(SkillDTO.Response.fromEntity(updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSkill(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {

        skillService.deleteSkill(id, userDetails.getUsername());
        return ResponseEntity.noContent().build();
    }

    // --- Skill Proof Links ---

    @PostMapping("/{skillId}/proofs")
    public ResponseEntity<SkillProofLinkDTO.Response> addProofLink(
            @PathVariable Long skillId,
            @Valid @RequestBody SkillProofLinkDTO.Request request,
            @AuthenticationPrincipal UserDetails userDetails) {

        SkillProofLink saved = skillService.addProofLink(
                skillId,
                request.getTitle(),
                request.getUrl(),
                request.getProofType(),
                userDetails.getUsername()
        );
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(SkillProofLinkDTO.Response.fromEntity(saved));
    }

    @GetMapping("/{skillId}/proofs")
    public ResponseEntity<List<SkillProofLinkDTO.Response>> getProofLinks(
            @PathVariable Long skillId) {
        List<SkillProofLinkDTO.Response> links = skillService.getProofLinks(skillId)
                .stream()
                .map(SkillProofLinkDTO.Response::fromEntity)
                .toList();
        return ResponseEntity.ok(links);
    }

    @DeleteMapping("/{skillId}/proofs/{proofId}")
    public ResponseEntity<Void> deleteProofLink(
            @PathVariable Long skillId,
            @PathVariable Long proofId,
            @AuthenticationPrincipal UserDetails userDetails) {
        skillService.deleteProofLink(skillId, proofId, userDetails.getUsername());
        return ResponseEntity.noContent().build();
    }
}
