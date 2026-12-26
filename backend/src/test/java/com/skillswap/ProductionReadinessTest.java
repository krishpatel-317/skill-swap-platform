package com.skillswap;

import com.skillswap.entity.PasswordResetToken;
import com.skillswap.entity.User;
import com.skillswap.repository.PasswordResetTokenRepository;
import com.skillswap.repository.UserRepository;
import com.skillswap.security.RateLimitFilter;
import com.skillswap.service.EmailVerificationService;
import com.skillswap.service.PasswordResetService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ProductionReadinessTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordResetTokenRepository resetTokenRepository;
    @Autowired private PasswordResetService passwordResetService;

    @BeforeEach
    void cleanDb() {
        resetTokenRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    @DisplayName("GET /health returns 200 ok publicly")
    void healthEndpointWorks() throws Exception {
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));
    }

    @Test
    @DisplayName("Forgot/reset password: no enumeration, hashed token, single-use, expiry, new password works")
    void passwordResetFullFlow() throws Exception {
        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "maya",
                                  "email": "maya@example.com",
                                  "password": "oldpassword123"
                                }
                                """))
                .andExpect(status().isCreated());

        // Non-existent email returns identical 200 message
        String unknownResp = mockMvc.perform(post("/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "nobody@example.com"}
                                """))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        String knownResp = mockMvc.perform(post("/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "maya@example.com"}
                                """))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        assertThat(knownResp).isEqualTo(unknownResp);

        // Issue reset token we can inspect directly
        String rawToken = passwordResetService.requestReset("maya@example.com").orElseThrow();
        String expectedHash = EmailVerificationService.sha256Hex(rawToken);
        assertThat(resetTokenRepository.findByTokenHash(rawToken)).isEmpty();
        assertThat(resetTokenRepository.findByTokenHash(expectedHash)).isPresent();

        // Reset password -> 200
        mockMvc.perform(post("/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s", "password": "newpassword456"}
                                """.formatted(rawToken)))
                .andExpect(status().isOk());

        // Old password fails -> 401, new password succeeds -> 200
        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username": "maya", "password": "oldpassword123"}
                                """))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username": "maya", "password": "newpassword456"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists());

        // Reuse rejected -> 400
        mockMvc.perform(post("/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s", "password": "anotherpassword"}
                                """.formatted(rawToken)))
                .andExpect(status().isBadRequest());

        // Expired token rejected -> 400
        String expiredRaw = passwordResetService.requestReset("maya@example.com").orElseThrow();
        PasswordResetToken stored = resetTokenRepository
                .findByTokenHash(EmailVerificationService.sha256Hex(expiredRaw)).orElseThrow();
        stored.setExpiresAt(LocalDateTime.now().minusMinutes(5));
        resetTokenRepository.save(stored);

        mockMvc.perform(post("/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s", "password": "expiredpassword"}
                                """.formatted(expiredRaw)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("RateLimitFilter blocks the 11th login attempt with 429 and Retry-After")
    void rateLimiterBlocksExcessLoginAttempts() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(true);

        for (int i = 1; i <= 10; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/auth/login");
            req.addHeader("X-Forwarded-For", "203.0.113.42");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());
            assertThat(res.getStatus()).isEqualTo(200);
        }

        MockHttpServletRequest blockedReq = new MockHttpServletRequest("POST", "/auth/login");
        blockedReq.addHeader("X-Forwarded-For", "203.0.113.42");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        filter.doFilter(blockedReq, blockedRes, new MockFilterChain());

        assertThat(blockedRes.getStatus()).isEqualTo(429);
        assertThat(blockedRes.getHeader("Retry-After")).isNotBlank();
    }
}
