package com.skillswap;

import com.jayway.jsonpath.JsonPath;
import com.skillswap.entity.User;
import com.skillswap.repository.*;
import com.skillswap.service.WalletService;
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

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase10LaterFeaturesTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private SkillRepository skillRepository;
    @Autowired private GroupClassRepository groupClassRepository;
    @Autowired private GroupClassEnrollmentRepository enrollmentRepository;
    @Autowired private LearningSessionRepository sessionRepository;
    @Autowired private ChatMessageRepository chatRepository;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private WalletRepository walletRepository;
    @Autowired private CreditLedgerRepository ledgerRepository;
    @Autowired private EmailVerificationTokenRepository tokenRepository;
    @Autowired private WalletService walletService;

    @BeforeEach
    void cleanDb() {
        chatRepository.deleteAll();
        notificationRepository.deleteAll();
        enrollmentRepository.deleteAll();
        groupClassRepository.deleteAll();
        sessionRepository.deleteAll();
        ledgerRepository.deleteAll();
        walletRepository.deleteAll();
        skillRepository.deleteAll();
        tokenRepository.deleteAll();
        userRepository.deleteAll();
    }

    private String registerAndFund(String username, String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "%s",
                                  "email": "%s",
                                  "password": "password123"
                                }
                                """.formatted(username, email)))
                .andExpect(status().isCreated())
                .andReturn();
        User u = userRepository.findByUsername(username).orElseThrow();
        walletService.grantSignupBonusIfEligible(u.getId()); // 3 credits
        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

    @Test
    @DisplayName("Group classes: requires >=5 sessions & >=4.5 rating; max 5 learners; priority costs 1 credit")
    void groupClassesEligibilityCapAndPriority() throws Exception {
        String mentorJwt = registerAndFund("mentor", "mentor@example.com");
        Long skillId = ((Number) JsonPath.read(mockMvc.perform(post("/skills")
                        .header("Authorization", "Bearer " + mentorJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "System Design", "level": "EXPERT", "intent": "TEACH"}
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        String future = LocalDateTime.now().plusDays(3).withNano(0).toString();
        String body = """
                {
                  "skillId": %d,
                  "title": "Microservices Deep Dive",
                  "scheduledAt": "%s",
                  "maxLearners": 5
                }
                """.formatted(skillId, future);

        // New user (<5 sessions, 0 rating) -> rejected (409)
        mockMvc.perform(post("/group-classes")
                        .header("Authorization", "Bearer " + mentorJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isConflict());

        // Promote mentor to 5 sessions + 4.5 rating -> allowed!
        User mentor = userRepository.findByUsername("mentor").orElseThrow();
        mentor.setCompletedTeachCount(5);
        mentor.setAvgRating(new BigDecimal("4.50"));
        userRepository.save(mentor);

        Long classId = ((Number) JsonPath.read(mockMvc.perform(post("/group-classes")
                        .header("Authorization", "Bearer " + mentorJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        // Teacher cannot enroll in own class -> 400
        mockMvc.perform(post("/group-classes/" + classId + "/enroll")
                        .header("Authorization", "Bearer " + mentorJwt))
                .andExpect(status().isBadRequest());

        // Enroll 5 learners (learner1 with priority=true -> costs 1 credit!)
        for (int i = 1; i <= 5; i++) {
            String jwt = registerAndFund("learner" + i, "l" + i + "@example.com");
            mockMvc.perform(post("/group-classes/" + classId + "/enroll")
                            .header("Authorization", "Bearer " + jwt)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"priority": %s}
                                    """.formatted(i == 1)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.enrolledCount").value(i));
        }

        // learner1 paid 1 priority credit (3 - 1 = 2)
        Long l1Id = userRepository.findByUsername("learner1").orElseThrow().getId();
        assertThat(walletRepository.findById(l1Id).orElseThrow().getAvailableCredits()).isEqualTo(2);

        // 6th learner blocked -> 409 FULL
        String sixthJwt = registerAndFund("learner6", "l6@example.com");
        mockMvc.perform(post("/group-classes/" + classId + "/enroll")
                        .header("Authorization", "Bearer " + sixthJwt))
                .andExpect(status().isConflict());

        // Mentor received 5 enrollment notifications
        mockMvc.perform(get("/notifications/my")
                        .header("Authorization", "Bearer " + mentorJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(5));
    }

    @Test
    @DisplayName("Profile boost deducts 2 credits; chat is strictly participant-only and notifies recipient")
    void profileBoostAndSessionChat() throws Exception {
        String aliceJwt = registerAndFund("alice", "alice@example.com");
        String bobJwt = registerAndFund("bob", "bob@example.com");
        String eveJwt = registerAndFund("eve", "eve@example.com");

        // Boost profile: 3 -> 1 available
        mockMvc.perform(post("/wallet/boost")
                        .header("Authorization", "Bearer " + aliceJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.boostUntil").exists());

        Long aliceId = userRepository.findByUsername("alice").orElseThrow().getId();
        assertThat(walletRepository.findById(aliceId).orElseThrow().getAvailableCredits()).isEqualTo(1);

        // Second boost with only 1 credit left -> 409 Insufficient
        mockMvc.perform(post("/wallet/boost")
                        .header("Authorization", "Bearer " + aliceJwt))
                .andExpect(status().isConflict());

        // Create session between bob (teacher) and alice (learner) — alice has 1 credit, give her 2 more
        walletService.creditAvailable(aliceId, 2,
                com.skillswap.entity.CreditLedgerEntry.TxType.ADMIN_ADJUST,
                com.skillswap.entity.CreditLedgerEntry.ReferenceType.ADMIN,
                1L, "test-topup-alice", "Test topup");

        Long bobSkill = ((Number) JsonPath.read(mockMvc.perform(post("/skills")
                        .header("Authorization", "Bearer " + bobJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "Design", "level": "EXPERT", "intent": "TEACH"}
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        String future = LocalDateTime.now().plusDays(2).withNano(0).toString();
        Long sessionId = ((Number) JsonPath.read(mockMvc.perform(post("/sessions")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sessionType": "ONE_WAY",
                                  "skillId": %d,
                                  "scheduledAt": "%s",
                                  "goals": ["Frames", "Components"]
                                }
                                """.formatted(bobSkill, future)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        // Alice sends message -> 201
        mockMvc.perform(post("/sessions/" + sessionId + "/chat")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"content": "Looking forward to our session!"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.senderUsername").value("alice"));

        // Stranger Eve blocked -> 403
        mockMvc.perform(get("/sessions/" + sessionId + "/chat")
                        .header("Authorization", "Bearer " + eveJwt))
                .andExpect(status().isForbidden());

        // Bob reads message + marks notification read
        mockMvc.perform(get("/sessions/" + sessionId + "/chat")
                        .header("Authorization", "Bearer " + bobJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].content").value("Looking forward to our session!"));

        mockMvc.perform(put("/notifications/read-all")
                        .header("Authorization", "Bearer " + bobJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.markedRead").value(1));
    }
}
