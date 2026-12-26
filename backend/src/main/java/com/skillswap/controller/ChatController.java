package com.skillswap.controller;

import com.skillswap.entity.ChatMessage;
import com.skillswap.entity.LearningSession;
import com.skillswap.entity.User;
import com.skillswap.repository.ChatMessageRepository;
import com.skillswap.repository.UserRepository;
import com.skillswap.service.NotificationService;
import com.skillswap.service.SessionService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Builder;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Real-time session chat backed by WebSocket (STOMP) + persistent REST history.
 * STRICT participant-only access: only the session's teacher and learner can read or send.
 */
@RestController
@RequiredArgsConstructor
public class ChatController {

    private final SessionService sessionService;
    private final ChatMessageRepository chatRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final NotificationService notificationService;

    @Data
    public static class SendMessageRequest {
        @NotBlank @Size(max = 1000)
        private String content;
    }

    @Data
    @Builder
    public static class ChatMessageResponse {
        private Long id;
        private Long sessionId;
        private Long senderId;
        private String senderUsername;
        private String content;
        private LocalDateTime createdAt;

        static ChatMessageResponse from(ChatMessage m) {
            return ChatMessageResponse.builder()
                    .id(m.getId())
                    .sessionId(m.getSession().getId())
                    .senderId(m.getSender().getId())
                    .senderUsername(m.getSender().getUsername())
                    .content(m.getContent())
                    .createdAt(m.getCreatedAt())
                    .build();
        }
    }

    @GetMapping("/sessions/{sessionId}/chat")
    @Transactional(readOnly = true)
    public ResponseEntity<List<ChatMessageResponse>> getHistory(
            @PathVariable Long sessionId,
            @AuthenticationPrincipal UserDetails userDetails) {
        sessionService.getSessionForParticipant(sessionId, userDetails.getUsername());
        return ResponseEntity.ok(chatRepository.findBySessionIdWithSender(sessionId).stream()
                .map(ChatMessageResponse::from)
                .toList());
    }

    @PostMapping("/sessions/{sessionId}/chat")
    @Transactional
    public ResponseEntity<ChatMessageResponse> sendViaRest(
            @PathVariable Long sessionId,
            @Valid @RequestBody SendMessageRequest req,
            @AuthenticationPrincipal UserDetails userDetails) {
        ChatMessageResponse response = saveAndBroadcast(sessionId, userDetails.getUsername(), req.getContent());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @MessageMapping("/sessions/{sessionId}/chat")
    @Transactional
    public void sendViaWebSocket(@DestinationVariable Long sessionId,
                                 SendMessageRequest req,
                                 Principal principal) {
        if (principal == null || req == null || req.getContent() == null || req.getContent().isBlank()) {
            return;
        }
        saveAndBroadcast(sessionId, principal.getName(), req.getContent());
    }

    private ChatMessageResponse saveAndBroadcast(Long sessionId, String senderUsername, String content) {
        LearningSession session = sessionService.getSessionForParticipant(sessionId, senderUsername);
        User sender = userRepository.findByUsername(senderUsername)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        ChatMessage saved = chatRepository.save(ChatMessage.builder()
                .session(session)
                .sender(sender)
                .content(content.trim())
                .build());

        ChatMessageResponse dto = ChatMessageResponse.from(saved);
        messagingTemplate.convertAndSend("/topic/sessions/" + sessionId, dto);

        User recipient = session.getTeacher().getId().equals(sender.getId())
                ? session.getLearner() : session.getTeacher();
        notificationService.notify(
                recipient,
                "CHAT_MESSAGE",
                "New message from @" + sender.getUsername(),
                content.length() > 120 ? content.substring(0, 120) + "..." : content
        );
        return dto;
    }
}
