package com.skillswap.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Simple in-memory sliding-window rate limiter protecting auth & email endpoints
 * from brute-force login attempts and email-sending abuse.
 *
 * Respects X-Forwarded-For when running behind Render / reverse proxies.
 * Note: For multi-instance horizontal scaling, replace the map with Redis.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private record Rule(int maxRequests, long windowMs) {}

    private static final Map<String, Rule> RULES = Map.of(
            "POST:/auth/login", new Rule(10, 5 * 60_000L),
            "POST:/auth/register", new Rule(5, 15 * 60_000L),
            "POST:/users/register", new Rule(5, 15 * 60_000L),
            "POST:/auth/forgot-password", new Rule(5, 15 * 60_000L),
            "POST:/auth/resend-verification", new Rule(3, 15 * 60_000L)
    );

    private final boolean enabled;
    private final ConcurrentHashMap<String, Deque<Long>> buckets = new ConcurrentHashMap<>();

    public RateLimitFilter(@Value("${app.rate-limit.enabled:true}") boolean enabled) {
        this.enabled = enabled;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        if (!enabled) {
            filterChain.doFilter(request, response);
            return;
        }

        String key = request.getMethod().toUpperCase() + ":" + request.getRequestURI();
        Rule rule = RULES.get(key);
        if (rule == null) {
            filterChain.doFilter(request, response);
            return;
        }

        String clientIp = extractClientIp(request);
        String bucketKey = key + ":" + clientIp;
        long now = System.currentTimeMillis();
        long cutoff = now - rule.windowMs();

        Deque<Long> timestamps = buckets.computeIfAbsent(bucketKey, k -> new ArrayDeque<>());
        long retryAfterSeconds = 0;
        boolean allowed;

        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst() <= cutoff) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= rule.maxRequests()) {
                allowed = false;
                long oldest = timestamps.peekFirst() != null ? timestamps.peekFirst() : now;
                retryAfterSeconds = Math.max(1, (rule.windowMs() - (now - oldest)) / 1000L);
            } else {
                timestamps.addLast(now);
                allowed = true;
            }
        }

        if (!allowed) {
            response.setStatus(429);
            response.setHeader("Retry-After", String.valueOf(retryAfterSeconds));
            response.setContentType("application/json");
            response.getWriter().write("""
                    {
                        "status": 429,
                        "error": "Too Many Requests",
                        "message": "Too many attempts. Please wait %d seconds and try again.",
                        "timestamp": "%s"
                    }
                    """.formatted(retryAfterSeconds, LocalDateTime.now()));
            return;
        }

        filterChain.doFilter(request, response);
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }

    public void resetAll() {
        buckets.clear();
    }
}
