package com.skillswap.controller;

import com.skillswap.dto.SwapRequestDTO;
import com.skillswap.entity.SwapRequest;
import com.skillswap.service.SwapRequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/swap-requests")
@RequiredArgsConstructor
public class SwapRequestController {

    private final SwapRequestService swapRequestService;

    /**
     * SECURITY FIX: Sender is taken from the logged-in user (JWT), not request body.
     */
    @PostMapping
    public ResponseEntity<SwapRequestDTO.Response> createSwapRequest(
            @Valid @RequestBody SwapRequestDTO.Request request,
            @AuthenticationPrincipal UserDetails userDetails) {

        SwapRequest swapRequest = swapRequestService.createSwapRequest(
                userDetails.getUsername(),
                request.getReceiverId(),
                request.getOfferedSkillId(),
                request.getRequestedSkillId(),
                request.getMessage()
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(SwapRequestDTO.Response.fromEntity(swapRequest));
    }

    /**
     * List swap requests where the logged-in user is either sender or receiver.
     */
    @GetMapping("/my")
    public ResponseEntity<List<SwapRequestDTO.Response>> getMySwapRequests(
            @AuthenticationPrincipal UserDetails userDetails) {

        List<SwapRequestDTO.Response> list = swapRequestService
                .getMySwapRequests(userDetails.getUsername())
                .stream()
                .map(SwapRequestDTO.Response::fromEntity)
                .toList();
        return ResponseEntity.ok(list);
    }

    @PutMapping("/{id}/accept")
    public ResponseEntity<SwapRequestDTO.Response> acceptRequest(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {

        SwapRequest updated = swapRequestService.acceptRequest(
                id, userDetails.getUsername());
        return ResponseEntity.ok(SwapRequestDTO.Response.fromEntity(updated));
    }

    @PutMapping("/{id}/reject")
    public ResponseEntity<SwapRequestDTO.Response> rejectRequest(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {

        SwapRequest updated = swapRequestService.rejectRequest(
                id, userDetails.getUsername());
        return ResponseEntity.ok(SwapRequestDTO.Response.fromEntity(updated));
    }

    /**
     * SECURITY FIX: Only the two participants (sender or receiver) can view this request.
     */
    @GetMapping("/{id}")
    public ResponseEntity<SwapRequestDTO.Response> getSwapRequest(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {

        SwapRequest request = swapRequestService.getSwapRequestById(
                id, userDetails.getUsername());
        return ResponseEntity.ok(SwapRequestDTO.Response.fromEntity(request));
    }
}