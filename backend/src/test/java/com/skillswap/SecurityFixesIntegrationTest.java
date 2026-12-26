package com.skillswap;

import com.jayway.jsonpath.JsonPath;
import com.skillswap.entity.User;
import com.skillswap.repository.ReviewRepository;
import com.skillswap.repository.SkillRepository;
import com.skillswap.repository.SwapRequestRepository;
import com.skillswap.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityFixesIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private SkillRepository skillRepository;
    @Autowired private SwapRequestRepository swapRequestRepository;
    @Autowired private ReviewRepository reviewRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @BeforeEach
    void cleanDb() {
        reviewRepository.deleteAll();
        swapRequestRepository.deleteAll();
        skillRepository.deleteAll();
        userRepository.deleteAll();
    }

    private String registerAndGetToken(String username, String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "%s",
                                  "email": "%s",
                                  "password": "%s",
                                  "bio": "Hello"
                                }
                                """.formatted(username, email, password)))
                .andExpect(status().isCreated())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

    private Long registerAndGetId(String username, String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "%s",
                                  "email": "%s",
                                  "password": "%s",
                                  "bio": "Hello"
                                }
                                """.formatted(username, email, password)))
                .andExpect(status().isCreated())
                .andReturn();
        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.user.id");
        return id.longValue();
    }

    private String loginAndGetToken(String username, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "%s",
                                  "password": "%s"
                                }
                                """.formatted(username, password)))
                .andExpect(status().isOk())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

    @Test
    @DisplayName("FIX 1: Registration ignores role='ADMIN' sent by client and always assigns USER")
    void registerNeverAcceptsAdminRole() throws Exception {
        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "sneaky",
                                  "email": "sneaky@example.com",
                                  "password": "password123",
                                  "role": "ADMIN"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("USER"));

        mockMvc.perform(post("/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "sneaky2",
                                  "email": "sneaky2@example.com",
                                  "password": "password123",
                                  "role": "ADMIN"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("USER"));

        assertThat(userRepository.findByUsername("sneaky")).get()
                .extracting(User::getRole).isEqualTo(User.Role.USER);
        assertThat(userRepository.findByUsername("sneaky2")).get()
                .extracting(User::getRole).isEqualTo(User.Role.USER);
    }

    @Test
    @DisplayName("JWT: Unauthenticated and tampered tokens get 401; valid JWT accesses /auth/me")
    void jwtAuthenticationFlow() throws Exception {
        mockMvc.perform(get("/auth/me"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/auth/me")
                        .header("Authorization", "Bearer tampered.jwt.token"))
                .andExpect(status().isUnauthorized());

        registerAndGetToken("alice", "alice@example.com", "password123");
        String token = loginAndGetToken("alice", "password123");

        mockMvc.perform(get("/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("alice"))
                .andExpect(jsonPath("$.role").value("USER"));

        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username": "alice", "password": "wrongpassword"}
                                """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("FIX 2: Users can update only their own account")
    void userCanUpdateOnlyOwnAccount() throws Exception {
        String aliceToken = registerAndGetToken("alice", "alice@example.com", "password123");
        Long bobId = registerAndGetId("bob", "bob@example.com", "password123");
        Long aliceId = userRepository.findByUsername("alice").orElseThrow().getId();

        // Alice tries to edit Bob -> 403
        mockMvc.perform(put("/users/" + bobId)
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "hacked",
                                  "email": "bob@example.com",
                                  "bio": "Hacked bio"
                                }
                                """))
                .andExpect(status().isForbidden());

        // Alice edits herself WITHOUT resending password -> 200
        mockMvc.perform(put("/users/" + aliceId)
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "alice",
                                  "email": "alice@example.com",
                                  "bio": "Updated bio"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bio").value("Updated bio"));
    }

    @Test
    @DisplayName("FIX 3: Skill owner and swap sender come from JWT, ignoring spoofed IDs in body")
    void ownerAndSenderTakenFromLoggedInUser() throws Exception {
        String aliceToken = registerAndGetToken("alice", "alice@example.com", "password123");
        String bobToken = registerAndGetToken("bob", "bob@example.com", "password123");
        Long aliceId = userRepository.findByUsername("alice").orElseThrow().getId();
        Long bobId = userRepository.findByUsername("bob").orElseThrow().getId();

        // Alice tries to create a skill passing Bob's ownerId -> owner must still be Alice
        MvcResult aliceSkillRes = mockMvc.perform(post("/skills")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Java",
                                  "description": "Spring Boot",
                                  "level": "EXPERT",
                                  "ownerId": %d
                                }
                                """.formatted(bobId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.ownerId").value(aliceId))
                .andExpect(jsonPath("$.ownerUsername").value("alice"))
                .andReturn();
        Long aliceSkillId = ((Number) JsonPath.read(
                aliceSkillRes.getResponse().getContentAsString(), "$.id")).longValue();

        MvcResult bobSkillRes = mockMvc.perform(post("/skills")
                        .header("Authorization", "Bearer " + bobToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Figma",
                                  "description": "UI Design",
                                  "level": "EXPERT"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        Long bobSkillId = ((Number) JsonPath.read(
                bobSkillRes.getResponse().getContentAsString(), "$.id")).longValue();

        // Alice tries to send swap request spoofing senderId=bobId -> sender must still be Alice
        mockMvc.perform(post("/swap-requests")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "senderId": %d,
                                  "receiverId": %d,
                                  "offeredSkillId": %d,
                                  "requestedSkillId": %d,
                                  "message": "Let's swap!"
                                }
                                """.formatted(bobId, bobId, aliceSkillId, bobSkillId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.senderId").value(aliceId))
                .andExpect(jsonPath("$.senderUsername").value("alice"))
                .andExpect(jsonPath("$.receiverId").value(bobId));
    }

    @Test
    @DisplayName("FIX 4 & 5: Strict participant-only view (even ADMIN denied) AND both participants can review once each")
    void participantOnlyViewAndBothCanReviewOnceEach() throws Exception {
        String aliceToken = registerAndGetToken("alice", "alice@example.com", "password123");
        String bobToken = registerAndGetToken("bob", "bob@example.com", "password123");
        String charlieToken = registerAndGetToken("charlie", "charlie@example.com", "password123");

        User admin = User.builder()
                .username("admin")
                .email("admin@skillswap.com")
                .password(passwordEncoder.encode("adminpass123"))
                .role(User.Role.ADMIN)
                .build();
        userRepository.save(admin);
        String adminToken = loginAndGetToken("admin", "adminpass123");

        Long bobId = userRepository.findByUsername("bob").orElseThrow().getId();

        Long aliceSkillId = ((Number) JsonPath.read(mockMvc.perform(post("/skills")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "Java", "description": "Core Java", "level": "EXPERT"}
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        Long bobSkillId = ((Number) JsonPath.read(mockMvc.perform(post("/skills")
                        .header("Authorization", "Bearer " + bobToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "UI Design", "description": "Figma", "level": "EXPERT"}
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        Long swapId = ((Number) JsonPath.read(mockMvc.perform(post("/swap-requests")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "receiverId": %d,
                                  "offeredSkillId": %d,
                                  "requestedSkillId": %d,
                                  "message": "Swap Java for UI?"
                                }
                                """.formatted(bobId, aliceSkillId, bobSkillId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        // FIX 4: Only Alice and Bob can view — Charlie AND ADMIN get 403
        mockMvc.perform(get("/swap-requests/" + swapId)
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/swap-requests/" + swapId)
                        .header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/swap-requests/" + swapId)
                        .header("Authorization", "Bearer " + charlieToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/swap-requests/" + swapId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        // Bob accepts
        mockMvc.perform(put("/swap-requests/" + swapId + "/accept")
                        .header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));

        // FIX 5: Alice reviews Bob -> 201; Alice again -> 409
        mockMvc.perform(post("/reviews")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"swapRequestId": %d, "rating": 5, "comment": "Great teacher!"}
                                """.formatted(swapId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.revieweeUsername").value("bob"));

        mockMvc.perform(post("/reviews")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"swapRequestId": %d, "rating": 4, "comment": "Duplicate!"}
                                """.formatted(swapId)))
                .andExpect(status().isConflict());

        // FIX 5: Bob reviews Alice -> 201; Bob again -> 409
        mockMvc.perform(post("/reviews")
                        .header("Authorization", "Bearer " + bobToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"swapRequestId": %d, "rating": 5, "comment": "Loved the Java session!"}
                                """.formatted(swapId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.revieweeUsername").value("alice"));

        mockMvc.perform(post("/reviews")
                        .header("Authorization", "Bearer " + bobToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"swapRequestId": %d, "rating": 3, "comment": "Duplicate!"}
                                """.formatted(swapId)))
                .andExpect(status().isConflict());

        // Charlie cannot review -> 403
        mockMvc.perform(post("/reviews")
                        .header("Authorization", "Bearer " + charlieToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"swapRequestId": %d, "rating": 1, "comment": "Stranger"}
                                """.formatted(swapId)))
                .andExpect(status().isForbidden());
    }
}

