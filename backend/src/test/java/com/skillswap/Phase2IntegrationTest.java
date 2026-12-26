package com.skillswap;

import com.jayway.jsonpath.JsonPath;
import com.skillswap.entity.EmailVerificationToken;
import com.skillswap.entity.User;
import com.skillswap.repository.*;
import com.skillswap.service.EmailVerificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase2IntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private SkillRepository skillRepository;
    @Autowired private SkillProofLinkRepository proofLinkRepository;
    @Autowired private SwapRequestRepository swapRequestRepository;
    @Autowired private ReviewRepository reviewRepository;
    @Autowired private EmailVerificationTokenRepository tokenRepository;
    @Autowired private EmailVerificationService emailVerificationService;

    @BeforeEach
    void cleanDb() {
        proofLinkRepository.deleteAll();
        reviewRepository.deleteAll();
        swapRequestRepository.deleteAll();
        skillRepository.deleteAll();
        tokenRepository.deleteAll();
        userRepository.deleteAll();
    }

    private String registerAndGetToken(String username, String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "%s",
                                  "email": "%s",
                                  "password": "password123",
                                  "displayName": "%s Display"
                                }
                                """.formatted(username, email, username)))
                .andExpect(status().isCreated())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

    @Test
    @DisplayName("Email verification: hashed in DB, valid verifies, reuse/expired rejected")
    void emailVerificationFlow() throws Exception {
        String jwt = registerAndGetToken("alice", "alice@example.com");
        User alice = userRepository.findByUsername("alice").orElseThrow();
        assertThat(alice.isEmailVerified()).isFalse();

        // Issue a fresh token so we have the raw value to test verification
        String rawToken = emailVerificationService.createAndSendToken(alice);
        String expectedHash = EmailVerificationService.sha256Hex(rawToken);

        // Verify DB stores ONLY the hash, never the raw token
        assertThat(tokenRepository.findByTokenHash(rawToken)).isEmpty();
        assertThat(tokenRepository.findByTokenHash(expectedHash)).isPresent();

        // Valid verification -> 200
        mockMvc.perform(post("/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s"}
                                """.formatted(rawToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.emailVerified").value(true));

        assertThat(userRepository.findByUsername("alice").orElseThrow().isEmailVerified()).isTrue();

        // Reusing same token -> 400
        mockMvc.perform(get("/auth/verify-email").param("token", rawToken))
                .andExpect(status().isBadRequest());

        // Resending when already verified -> 409
        mockMvc.perform(post("/auth/resend-verification")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isConflict());

        // Changing email resets emailVerified -> false
        mockMvc.perform(put("/users/" + alice.getId())
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "alice",
                                  "email": "alice-new@example.com",
                                  "displayName": "Alice Updated",
                                  "timezone": "Asia/Kolkata",
                                  "languages": "English, Hindi",
                                  "passportPublic": false
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.emailVerified").value(false))
                .andExpect(jsonPath("$.timezone").value("Asia/Kolkata"))
                .andExpect(jsonPath("$.passportPublic").value(false));

        // Expired token rejected -> 400
        User updatedAlice = userRepository.findByUsername("alice").orElseThrow();
        String expiredRaw = emailVerificationService.createAndSendToken(updatedAlice);
        EmailVerificationToken stored = tokenRepository
                .findByTokenHash(EmailVerificationService.sha256Hex(expiredRaw)).orElseThrow();
        stored.setExpiresAt(LocalDateTime.now().minusMinutes(5));
        tokenRepository.save(stored);

        mockMvc.perform(get("/auth/verify-email").param("token", expiredRaw))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Skills: TEACH/LEARN intents, duplicate rules, login required, search, filters & pagination")
    void skillsSearchFiltersAndPagination() throws Exception {
        // Logged-out visitor CANNOT browse skills -> 401
        mockMvc.perform(get("/skills"))
                .andExpect(status().isUnauthorized());

        String aliceJwt = registerAndGetToken("alice", "alice@example.com");
        String bobJwt = registerAndGetToken("bob", "bob@example.com");

        // Same skill name allowed once as TEACH and once as LEARN
        mockMvc.perform(post("/skills")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Java",
                                  "category": "Programming",
                                  "description": "Spring Boot & REST APIs",
                                  "level": "EXPERT",
                                  "intent": "TEACH"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.intent").value("TEACH"))
                .andExpect(jsonPath("$.displayName").value("Java"))
                .andExpect(jsonPath("$.name").value("java"));

        mockMvc.perform(post("/skills")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Java",
                                  "category": "Programming",
                                  "level": "EXPERT",
                                  "intent": "TEACH"
                                }
                                """))
                .andExpect(status().isConflict());

        mockMvc.perform(post("/skills")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Figma",
                                  "category": "Design",
                                  "description": "Want to learn prototyping",
                                  "level": "BEGINNER",
                                  "intent": "LEARN"
                                }
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/skills")
                        .header("Authorization", "Bearer " + bobJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Figma",
                                  "category": "Design",
                                  "description": "UI/UX Systems",
                                  "level": "EXPERT",
                                  "intent": "TEACH"
                                }
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/skills")
                        .header("Authorization", "Bearer " + bobJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Python",
                                  "category": "Programming",
                                  "description": "Data analysis",
                                  "level": "INTERMEDIATE",
                                  "intent": "TEACH"
                                }
                                """))
                .andExpect(status().isCreated());

        // Filter by intent=TEACH & category=Programming
        mockMvc.perform(get("/skills")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .param("intent", "TEACH")
                        .param("category", "Programming"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));

        // Search q=spring
        mockMvc.perform(get("/skills")
                        .header("Authorization", "Bearer " + bobJwt)
                        .param("q", "spring"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].name").value("java"));

        // Pagination: 4 total skills, size=2 -> 2 pages
        mockMvc.perform(get("/skills")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .param("page", "0")
                        .param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(4))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.first").value(true))
                .andExpect(jsonPath("$.last").value(false));
    }

    @Test
    @DisplayName("Proof links: owner can add/delete valid https links; bad URLs & non-owners rejected")
    void proofLinksFlow() throws Exception {
        String aliceJwt = registerAndGetToken("alice", "alice@example.com");
        String bobJwt = registerAndGetToken("bob", "bob@example.com");

        Long skillId = ((Number) JsonPath.read(mockMvc.perform(post("/skills")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "Spring Boot", "level": "EXPERT", "intent": "TEACH"}
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        // Reject javascript: URL -> 400
        mockMvc.perform(post("/skills/" + skillId + "/proofs")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title": "XSS", "url": "javascript:alert(1)", "proofType": "OTHER"}
                                """))
                .andExpect(status().isBadRequest());

        // Non-owner cannot add -> 403
        mockMvc.perform(post("/skills/" + skillId + "/proofs")
                        .header("Authorization", "Bearer " + bobJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title": "Repo", "url": "https://github.com/bob/repo", "proofType": "GITHUB"}
                                """))
                .andExpect(status().isForbidden());

        // Owner adds valid proof link -> 201
        Long proofId = ((Number) JsonPath.read(mockMvc.perform(post("/skills/" + skillId + "/proofs")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title": "My API Repo", "url": "https://github.com/alice/api", "proofType": "GITHUB"}
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        // Authenticated user can read proof links -> 200
        mockMvc.perform(get("/skills/" + skillId + "/proofs")
                        .header("Authorization", "Bearer " + bobJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("My API Repo"));

        // Non-owner cannot delete -> 403
        mockMvc.perform(delete("/skills/" + skillId + "/proofs/" + proofId)
                        .header("Authorization", "Bearer " + bobJwt))
                .andExpect(status().isForbidden());

        // Owner deletes -> 204
        mockMvc.perform(delete("/skills/" + skillId + "/proofs/" + proofId)
                        .header("Authorization", "Bearer " + aliceJwt))
                .andExpect(status().isNoContent());
    }
}
