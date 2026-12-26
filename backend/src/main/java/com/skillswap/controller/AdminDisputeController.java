package com.skillswap.controller;

import com.skillswap.dto.SessionDTO;
import com.skillswap.entity.SessionDispute;
import com.skillswap.service.SessionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * ADMIN-only endpoints for reviewing and resolving session disputes.
 */
@RestController
@RequestMapping("/admin/disputes")
@RequiredArgsConstructor
public class AdminDisputeController {

    private final SessionService sessionService;

    @GetMapping
    public ResponseEntity<List<SessionDTO.DisputeResponse>> listDisputes(
            @RequestParam(required = false) SessionDispute.DisputeStatus status) {
        List<SessionDTO.DisputeResponse> list = sessionService.listDisputes(status)
                .stream()
                .map(SessionDTO.DisputeResponse::fromEntity)
                .toList();
        return ResponseEntity.ok(list);
    }

    @PostMapping("/{disputeId}/resolve")
    public ResponseEntity<SessionDTO.DisputeResponse> resolveDispute(
            @PathVariable Long disputeId,
            @Valid @RequestBody SessionDTO.ResolveDisputeRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        SessionDispute resolved = sessionService.resolveDispute(
                disputeId,
                userDetails.getUsername(),
                request.getResolution(),
                request.getAdminNotes()
        );
        return ResponseEntity.ok(SessionDTO.DisputeResponse.fromEntity(resolved));
    }
}
