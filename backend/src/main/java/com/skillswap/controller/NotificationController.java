package com.skillswap.controller;

import com.skillswap.entity.Notification;
import com.skillswap.service.NotificationService;
import lombok.Builder;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @Data
    @Builder
    public static class NotificationResponse {
        private Long id;
        private String type;
        private String title;
        private String message;
        private boolean read;
        private LocalDateTime createdAt;

        static NotificationResponse from(Notification n) {
            return NotificationResponse.builder()
                    .id(n.getId())
                    .type(n.getType())
                    .title(n.getTitle())
                    .message(n.getMessage())
                    .read(n.isRead())
                    .createdAt(n.getCreatedAt())
                    .build();
        }
    }

    @GetMapping("/my")
    public ResponseEntity<Map<String, Object>> getMy(@AuthenticationPrincipal UserDetails userDetails) {
        List<NotificationResponse> items = notificationService
                .getMyNotifications(userDetails.getUsername()).stream()
                .map(NotificationResponse::from)
                .toList();
        long unread = notificationService.getUnreadCount(userDetails.getUsername());
        return ResponseEntity.ok(Map.of("unreadCount", unread, "items", items));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markRead(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        notificationService.markRead(id, userDetails.getUsername());
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/read-all")
    public ResponseEntity<Map<String, Integer>> markAllRead(
            @AuthenticationPrincipal UserDetails userDetails) {
        int updated = notificationService.markAllRead(userDetails.getUsername());
        return ResponseEntity.ok(Map.of("markedRead", updated));
    }
}
