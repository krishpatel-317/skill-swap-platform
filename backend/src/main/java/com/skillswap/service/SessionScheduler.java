package com.skillswap.service;

import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Periodically auto-completes ACCEPTED sessions whose 48-hour post-session
 * window expired without any dispute.
 */
@Component
@RequiredArgsConstructor
public class SessionScheduler {

    private final SessionService sessionService;

    @Scheduled(fixedDelayString = "${app.scheduler.auto-complete-ms:300000}")
    public void runAutoComplete() {
        sessionService.autoCompleteDueSessions();
    }
}
