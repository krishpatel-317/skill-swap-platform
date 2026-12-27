package com.skillswap.controller;

import com.skillswap.dto.SessionDTO;
import com.skillswap.entity.LearningSession;
import com.skillswap.entity.SessionDispute;
import com.skillswap.service.SessionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/sessions")
@RequiredArgsConstructor
public class SessionController {

    private final SessionService sessionService;

    @PostMapping
    public ResponseEntity<SessionDTO.Response> createSession(
            @Valid @RequestBody SessionDTO.CreateRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        LearningSession saved = sessionService.createSession(userDetails.getUsername(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(SessionDTO.Response.fromEntity(saved, 0));
    }

    @GetMapping("/my")
    public ResponseEntity<List<SessionDTO.Response>> getMySessions(
            @AuthenticationPrincipal UserDetails userDetails) {
        List<SessionDTO.Response> list = sessionService.getMySessions(userDetails.getUsername())
                .stream()
                .map(s -> SessionDTO.Response.fromEntity(
                        s, sessionService.getConfirmationCount(s.getId())))
                .toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<SessionDTO.Response> getSession(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        LearningSession s = sessionService.getSessionForParticipant(id, userDetails.getUsername());
        return ResponseEntity.ok(SessionDTO.Response.fromEntity(
                s, sessionService.getConfirmationCount(id)));
    }

    @PutMapping("/{id}/accept")
    public ResponseEntity<SessionDTO.Response> acceptSession(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        LearningSession s = sessionService.acceptSession(id, userDetails.getUsername());
        return ResponseEntity.ok(SessionDTO.Response.fromEntity(
                s, sessionService.getConfirmationCount(id)));
    }

    @PutMapping("/{id}/confirm")
    public ResponseEntity<SessionDTO.Response> confirmCompletion(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        LearningSession s = sessionService.confirmCompletion(id, userDetails.getUsername());
        return ResponseEntity.ok(SessionDTO.Response.fromEntity(
                s, sessionService.getConfirmationCount(id)));
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<SessionDTO.Response> cancelSession(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) SessionDTO.CancelRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        String reason = request != null ? request.getReason() : null;
        LearningSession s = sessionService.cancelSession(id, userDetails.getUsername(), reason);
        return ResponseEntity.ok(SessionDTO.Response.fromEntity(
                s, sessionService.getConfirmationCount(id)));
    }

    @PostMapping("/{id}/dispute")
    public ResponseEntity<SessionDTO.DisputeResponse> raiseDispute(
            @PathVariable Long id,
            @Valid @RequestBody SessionDTO.DisputeRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        SessionDispute d = sessionService.raiseDispute(
                id, userDetails.getUsername(), request.getReason());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(SessionDTO.DisputeResponse.fromEntity(d));
    }

    @PutMapping("/{id}/meeting-link")
    public ResponseEntity<SessionDTO.Response> updateMeetingLink(
            @PathVariable Long id,
            @Valid @RequestBody SessionDTO.MeetingLinkRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        LearningSession s = sessionService.updateMeetingLink(
                id, userDetails.getUsername(), request.getMeetingLink());
        return ResponseEntity.ok(SessionDTO.Response.fromEntity(
                s, sessionService.getConfirmationCount(id)));
    }

    @PutMapping("/{id}/goals/{goalId}/toggle")
    public ResponseEntity<SessionDTO.Response> toggleGoal(
            @PathVariable Long id,
            @PathVariable Long goalId,
            @AuthenticationPrincipal UserDetails userDetails) {
        LearningSession s = sessionService.toggleGoal(id, goalId, userDetails.getUsername());
        return ResponseEntity.ok(SessionDTO.Response.fromEntity(
                s, sessionService.getConfirmationCount(id)));
    }
}
