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

import java.time.LocalDateTime;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase6ReviewsAndPassportTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private SkillRepository skillRepository;
    @Autowired private SkillProofLinkRepository proofLinkRepository;
    @Autowired private LearningSessionRepository sessionRepository;
    @Autowired private SessionConfirmationRepository confirmationRepository;
    @Autowired private ReviewRepository reviewRepository;
    @Autowired private WalletRepository walletRepository;
    @Autowired private CreditLedgerRepository ledgerRepository;
    @Autowired private TeachingMilestoneRepository milestoneRepository;
    @Autowired private EmailVerificationTokenRepository tokenRepository;
    @Autowired private WalletService walletService;

    @BeforeEach
    void cleanDb() {
        reviewRepository.deleteAll();
        proofLinkRepository.deleteAll();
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
                                  "password": "password123",
                                  "displayName": "%s Pro"
                                }
                                """.formatted(username, email, username)))
                .andExpect(status().isCreated())
                .andReturn();
        User u = userRepository.findByUsername(username).orElseThrow();
        walletService.grantSignupBonusIfEligible(u.getId());
        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

    @Test
    @DisplayName("Session reviews update avgRating, allow both once each, and power public Skills Passport")
    void sessionReviewsAndPublicPassport() throws Exception {
        String teacherJwt = registerAndFund("alice", "alice-secret@example.com");
        String learnerJwt = registerAndFund("bob", "bob-secret@example.com");
        String strangerJwt = registerAndFund("eve", "eve@example.com");

        Long skillId = ((Number) JsonPath.read(mockMvc.perform(post("/skills")
                        .header("Authorization", "Bearer " + teacherJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Java",
                                  "category": "Programming",
                                  "level": "EXPERT",
                                  "intent": "TEACH"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        mockMvc.perform(post("/skills/" + skillId + "/proofs")
                        .header("Authorization", "Bearer " + teacherJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title": "GitHub Portfolio", "url": "https://github.com/alice", "proofType": "GITHUB"}
                                """))
                .andExpect(status().isCreated());

        String future = LocalDateTime.now().plusDays(2).withNano(0).toString();
        Long sessionId = ((Number) JsonPath.read(mockMvc.perform(post("/sessions")
                        .header("Authorization", "Bearer " + learnerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sessionType": "ONE_WAY",
                                  "skillId": %d,
                                  "scheduledAt": "%s",
                                  "goals": ["Generics", "Streams"]
                                }
                                """.formatted(skillId, future)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        // Cannot review before COMPLETED -> 409
        mockMvc.perform(post("/reviews/session")
                        .header("Authorization", "Bearer " + learnerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"sessionId": %d, "rating": 5, "comment": "Too early"}
                                """.formatted(sessionId)))
                .andExpect(status().isConflict());

        mockMvc.perform(put("/sessions/" + sessionId + "/accept").header("Authorization", "Bearer " + teacherJwt))
                .andExpect(status().isOk());
        mockMvc.perform(put("/sessions/" + sessionId + "/confirm").header("Authorization", "Bearer " + learnerJwt))
                .andExpect(status().isOk());
        mockMvc.perform(put("/sessions/" + sessionId + "/confirm").header("Authorization", "Bearer " + teacherJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        // Stranger blocked -> 403
        mockMvc.perform(post("/reviews/session")
                        .header("Authorization", "Bearer " + strangerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"sessionId": %d, "rating": 1, "comment": "Fake"}
                                """.formatted(sessionId)))
                .andExpect(status().isForbidden());

        // Both participants review once each
        mockMvc.perform(post("/reviews/session")
                        .header("Authorization", "Bearer " + learnerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"sessionId": %d, "rating": 5, "comment": "Crystal clear!"}
                                """.formatted(sessionId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.revieweeUsername").value("alice"));

        mockMvc.perform(post("/reviews/session")
                        .header("Authorization", "Bearer " + learnerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"sessionId": %d, "rating": 4, "comment": "Duplicate"}
                                """.formatted(sessionId)))
                .andExpect(status().isConflict());

        mockMvc.perform(post("/reviews/session")
                        .header("Authorization", "Bearer " + teacherJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"sessionId": %d, "rating": 5, "comment": "Great learner!"}
                                """.formatted(sessionId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.revieweeUsername").value("bob"));

        // Logged-out visitor CAN view public Skills Passport (and NO email/private fields leaked!)
        mockMvc.perform(get("/passport/alice"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("alice"))
                .andExpect(jsonPath("$.avgRating").value(5.0))
                .andExpect(jsonPath("$.reviewCount").value(1))
                .andExpect(jsonPath("$.completedTeachCount").value(1))
                .andExpect(jsonPath("$.uniqueLearnersTaught").value(1))
                .andExpect(jsonPath("$.teachSkills[0].proofLinks[0].title").value("GitHub Portfolio"))
                .andExpect(jsonPath("$.recentReviews[0].comment").value("Crystal clear!"))
                .andExpect(jsonPath("$.email").doesNotExist());

        // Making passport private blocks public view -> 403
        User alice = userRepository.findByUsername("alice").orElseThrow();
        mockMvc.perform(put("/users/" + alice.getId())
                        .header("Authorization", "Bearer " + teacherJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "alice",
                                  "email": "alice-secret@example.com",
                                  "passportPublic": false
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(get("/passport/alice"))
                .andExpect(status().isForbidden());
    }
}
