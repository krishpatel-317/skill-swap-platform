package com.skillswap;

import com.jayway.jsonpath.JsonPath;
import com.skillswap.entity.LearningSession;
import com.skillswap.entity.User;
import com.skillswap.repository.*;
import com.skillswap.service.SessionService;
import com.skillswap.service.WalletService;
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

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase5SessionsAndEscrowTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private SkillRepository skillRepository;
    @Autowired private LearningSessionRepository sessionRepository;
    @Autowired private SessionConfirmationRepository confirmationRepository;
    @Autowired private SessionDisputeRepository disputeRepository;
    @Autowired private WalletRepository walletRepository;
    @Autowired private CreditLedgerRepository ledgerRepository;
    @Autowired private TeachingMilestoneRepository milestoneRepository;
    @Autowired private EmailVerificationTokenRepository tokenRepository;
    @Autowired private WalletService walletService;
    @Autowired private SessionService sessionService;
    @Autowired private PasswordEncoder passwordEncoder;

    @BeforeEach
    void cleanDb() {
        disputeRepository.deleteAll();
        confirmationRepository.deleteAll();
        sessionRepository.deleteAll();
        milestoneRepository.deleteAll();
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

    private Long addSkill(String jwt, String name) throws Exception {
        MvcResult res = mockMvc.perform(post("/skills")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "%s", "level": "EXPERT", "intent": "TEACH"}
                                """.formatted(name)))
                .andExpect(status().isCreated())
                .andReturn();
        return ((Number) JsonPath.read(res.getResponse().getContentAsString(), "$.id")).longValue();
    }

    private int available(String username) {
        Long id = userRepository.findByUsername(username).orElseThrow().getId();
        return walletRepository.findById(id).orElseThrow().getAvailableCredits();
    }

    private int locked(String username) {
        Long id = userRepository.findByUsername(username).orElseThrow().getId();
        return walletRepository.findById(id).orElseThrow().getLockedCredits();
    }

    @Test
    @DisplayName("One-way fee (2 first time, 1 after teaching), goals 2-3 check, both confirm, strict view")
    void oneWayFeeGoalsCompletionAndVisibility() throws Exception {
        String teacherJwt = registerAndFund("teacher", "t@example.com");
        String learnerJwt = registerAndFund("learner", "l@example.com");
        String strangerJwt = registerAndFund("stranger", "s@example.com");
        Long teacherSkill = addSkill(teacherJwt, "Java");
        Long learnerSkill = addSkill(learnerJwt, "Figma");

        String future = LocalDateTime.now().plusDays(2).withNano(0).toString();

        // Only 1 goal -> rejected (400)
        mockMvc.perform(post("/sessions")
                        .header("Authorization", "Bearer " + learnerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sessionType": "ONE_WAY",
                                  "skillId": %d,
                                  "scheduledAt": "%s",
                                  "goals": ["Only one"]
                                }
                                """.formatted(teacherSkill, future)))
                .andExpect(status().isBadRequest());

        // Valid request (2 goals) -> learner locks fee=2 + deposit=1 = 3
        Long sessionId = ((Number) JsonPath.read(mockMvc.perform(post("/sessions")
                        .header("Authorization", "Bearer " + learnerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sessionType": "ONE_WAY",
                                  "skillId": %d,
                                  "scheduledAt": "%s",
                                  "durationMinutes": 60,
                                  "meetingLink": "https://meet.example.com/abc",
                                  "goals": ["Understand Streams", "Build 1 REST endpoint"]
                                }
                                """.formatted(teacherSkill, future)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.feeAmount").value(2))
                .andExpect(jsonPath("$.depositPerUser").value(1))
                .andExpect(jsonPath("$.status").value("REQUESTED"))
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        assertThat(available("learner")).isEqualTo(0);
        assertThat(locked("learner")).isEqualTo(3);

        // Stranger CANNOT view session -> 403
        mockMvc.perform(get("/sessions/" + sessionId)
                        .header("Authorization", "Bearer " + strangerJwt))
                .andExpect(status().isForbidden());

        // Invalid transition: confirm before accept -> 409
        mockMvc.perform(put("/sessions/" + sessionId + "/confirm")
                        .header("Authorization", "Bearer " + learnerJwt))
                .andExpect(status().isConflict());

        // Teacher accepts -> locks 1 deposit
        mockMvc.perform(put("/sessions/" + sessionId + "/accept")
                        .header("Authorization", "Bearer " + teacherJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));
        assertThat(available("teacher")).isEqualTo(2);
        assertThat(locked("teacher")).isEqualTo(1);

        // Both confirm -> teacher gets 3 (own deposit) + 2 (fee) = 5; learner gets 1 (deposit)
        mockMvc.perform(put("/sessions/" + sessionId + "/confirm")
                        .header("Authorization", "Bearer " + learnerJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));

        mockMvc.perform(put("/sessions/" + sessionId + "/confirm")
                        .header("Authorization", "Bearer " + teacherJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        assertThat(available("teacher")).isEqualTo(5);
        assertThat(locked("teacher")).isEqualTo(0);
        assertThat(available("learner")).isEqualTo(1);
        assertThat(locked("learner")).isEqualTo(0);

        // Invalid transition: cancel COMPLETED session -> 409
        mockMvc.perform(put("/sessions/" + sessionId + "/cancel")
                        .header("Authorization", "Bearer " + learnerJwt))
                .andExpect(status().isConflict());

        // Now original "teacher" books a ONE_WAY session from "learner" -> fee is 1 (not 2!) because teacher has taught before
        mockMvc.perform(post("/sessions")
                        .header("Authorization", "Bearer " + teacherJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sessionType": "ONE_WAY",
                                  "skillId": %d,
                                  "scheduledAt": "%s",
                                  "goals": ["Learn Figma frames", "Create prototype"]
                                }
                                """.formatted(learnerSkill, future)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.feeAmount").value(1));
    }

    @Test
    @DisplayName("Early cancel (12h+) refunds all; late cancel (<12h) forfeits canceller deposit & refunds fee")
    void earlyAndLateCancelRules() throws Exception {
        String teacherJwt = registerAndFund("teacher", "t@example.com");
        String learnerJwt = registerAndFund("learner", "l@example.com");
        Long teacherSkill = addSkill(teacherJwt, "Python");

        // Early cancel (2 days away)
        String earlyTime = LocalDateTime.now().plusDays(2).withNano(0).toString();
        Long s1 = ((Number) JsonPath.read(mockMvc.perform(post("/sessions")
                        .header("Authorization", "Bearer " + learnerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sessionType": "ONE_WAY",
                                  "skillId": %d,
                                  "scheduledAt": "%s",
                                  "goals": ["Goal A", "Goal B"]
                                }
                                """.formatted(teacherSkill, earlyTime)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        mockMvc.perform(put("/sessions/" + s1 + "/accept")
                        .header("Authorization", "Bearer " + teacherJwt))
                .andExpect(status().isOk());

        mockMvc.perform(put("/sessions/" + s1 + "/cancel")
                        .header("Authorization", "Bearer " + learnerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reason": "Schedule changed"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        assertThat(available("learner")).isEqualTo(3);
        assertThat(available("teacher")).isEqualTo(3);
        assertThat(locked("learner")).isEqualTo(0);
        assertThat(locked("teacher")).isEqualTo(0);

        // Late cancel (2 hours away) by teacher -> teacher loses 1 deposit to learner; learner fee refunded
        String lateTime = LocalDateTime.now().plusHours(2).withNano(0).toString();
        Long s2 = ((Number) JsonPath.read(mockMvc.perform(post("/sessions")
                        .header("Authorization", "Bearer " + learnerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sessionType": "ONE_WAY",
                                  "skillId": %d,
                                  "scheduledAt": "%s",
                                  "goals": ["Goal A", "Goal B"]
                                }
                                """.formatted(teacherSkill, lateTime)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        mockMvc.perform(put("/sessions/" + s2 + "/accept")
                        .header("Authorization", "Bearer " + teacherJwt))
                .andExpect(status().isOk());

        mockMvc.perform(put("/sessions/" + s2 + "/cancel")
                        .header("Authorization", "Bearer " + teacherJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reason": "Last minute conflict"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        assertThat(available("learner")).isEqualTo(4); // 3 + 1 forfeited from teacher
        assertThat(available("teacher")).isEqualTo(2); // 3 - 1 forfeited
        assertThat(locked("learner")).isEqualTo(0);
        assertThat(locked("teacher")).isEqualTo(0);
    }

    @Test
    @DisplayName("48h auto-complete settles undisputed session and skips disputed session until ADMIN resolves")
    void autoCompleteAndAdminDisputeResolution() throws Exception {
        String teacherJwt = registerAndFund("teacher", "t@example.com");
        String learnerJwt = registerAndFund("learner", "l@example.com");
        Long teacherSkill = addSkill(teacherJwt, "SQL");

        User admin = userRepository.save(User.builder()
                .username("admin")
                .email("admin@skillswap.com")
                .password(passwordEncoder.encode("adminpass123"))
                .role(User.Role.ADMIN)
                .build());
        String adminJwt = JsonPath.read(mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username": "admin", "password": "adminpass123"}
                                """))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(), "$.token");

        String future = LocalDateTime.now().plusDays(1).withNano(0).toString();
        Long s1 = ((Number) JsonPath.read(mockMvc.perform(post("/sessions")
                        .header("Authorization", "Bearer " + learnerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sessionType": "ONE_WAY",
                                  "skillId": %d,
                                  "scheduledAt": "%s",
                                  "goals": ["Joins", "Indexes"]
                                }
                                """.formatted(teacherSkill, future)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        mockMvc.perform(put("/sessions/" + s1 + "/accept")
                        .header("Authorization", "Bearer " + teacherJwt))
                .andExpect(status().isOk());

        // Raise dispute -> credits stay locked, ADMIN cannot view /sessions/{id} directly
        Long disputeId = ((Number) JsonPath.read(mockMvc.perform(post("/sessions/" + s1 + "/dispute")
                        .header("Authorization", "Bearer " + learnerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reason": "Teacher did not join the call"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        mockMvc.perform(get("/sessions/" + s1).header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isForbidden());

        // Even if 48h clock expires, DISPUTED session MUST NOT auto-complete
        LearningSession disputed = sessionRepository.findById(s1).orElseThrow();
        disputed.setAutoCompleteAt(LocalDateTime.now().minusHours(1));
        sessionRepository.save(disputed);
        assertThat(sessionService.autoCompleteDueSessions()).isEqualTo(0);

        // Non-admin cannot access /admin/disputes -> 403
        mockMvc.perform(get("/admin/disputes").header("Authorization", "Bearer " + learnerJwt))
                .andExpect(status().isForbidden());

        // ADMIN resolves PENALIZE_TEACHER -> learner gets fee refunded + teacher's deposit (+1)
        mockMvc.perform(post("/admin/disputes/" + disputeId + "/resolve")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"resolution": "PENALIZE_TEACHER", "adminNotes": "Verified no-show"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"))
                .andExpect(jsonPath("$.resolution").value("PENALIZE_TEACHER"));

        assertThat(available("learner")).isEqualTo(4);
        assertThat(available("teacher")).isEqualTo(2);
        assertThat(locked("learner")).isEqualTo(0);
        assertThat(locked("teacher")).isEqualTo(0);

        // Now test auto-complete on a normal ACCEPTED session
        Long teacherSkill2 = addSkill(teacherJwt, "Postgres");
        Long s2 = ((Number) JsonPath.read(mockMvc.perform(post("/sessions")
                        .header("Authorization", "Bearer " + learnerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sessionType": "ONE_WAY",
                                  "skillId": %d,
                                  "scheduledAt": "%s",
                                  "goals": ["EXPLAIN", "Vacuum"]
                                }
                                """.formatted(teacherSkill2, future)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        mockMvc.perform(put("/sessions/" + s2 + "/accept")
                        .header("Authorization", "Bearer " + teacherJwt))
                .andExpect(status().isOk());

        LearningSession due = sessionRepository.findById(s2).orElseThrow();
        due.setAutoCompleteAt(LocalDateTime.now().minusMinutes(1));
        sessionRepository.save(due);

        assertThat(sessionService.autoCompleteDueSessions()).isEqualTo(1);
        assertThat(sessionRepository.findById(s2).orElseThrow().getStatus())
                .isEqualTo(LearningSession.SessionStatus.COMPLETED);
    }
}
