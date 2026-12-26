package com.skillswap;

import com.jayway.jsonpath.JsonPath;
import com.skillswap.entity.Circle;
import com.skillswap.entity.User;
import com.skillswap.repository.*;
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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase4MatchingAndCirclesTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private SkillRepository skillRepository;
    @Autowired private CircleRepository circleRepository;
    @Autowired private WalletRepository walletRepository;
    @Autowired private CreditLedgerRepository ledgerRepository;
    @Autowired private EmailVerificationTokenRepository tokenRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @BeforeEach
    void cleanDb() {
        circleRepository.deleteAll();
        skillRepository.deleteAll();
        ledgerRepository.deleteAll();
        walletRepository.deleteAll();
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
                                  "password": "password123"
                                }
                                """.formatted(username, email)))
                .andExpect(status().isCreated())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

    private Long addSkill(String jwt, String name, String level, String intent) throws Exception {
        MvcResult res = mockMvc.perform(post("/skills")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "%s",
                                  "level": "%s",
                                  "intent": "%s"
                                }
                                """.formatted(name, level, intent)))
                .andExpect(status().isCreated())
                .andReturn();
        return ((Number) JsonPath.read(res.getResponse().getContentAsString(), "$.id")).longValue();
    }

    @Test
    @DisplayName("Matching finds direct swaps FIRST and 3-person circles (A->B->C->A) second")
    void matchingDirectAndCircles() throws Exception {
        String aliceJwt = registerAndGetToken("alice", "alice@example.com");
        String bobJwt = registerAndGetToken("bob", "bob@example.com");
        String charlieJwt = registerAndGetToken("charlie", "charlie@example.com");
        String directJwt = registerAndGetToken("dave", "dave@example.com");

        // Direct swap: alice <-> dave (Java <-> Design)
        addSkill(aliceJwt, "Java", "EXPERT", "TEACH");
        addSkill(aliceJwt, "Design", "BEGINNER", "LEARN");
        addSkill(directJwt, "Design", "EXPERT", "TEACH");
        addSkill(directJwt, "Java", "BEGINNER", "LEARN");

        // 3-person circle: alice -> charlie (Java), charlie -> bob (Python), bob -> alice (Design)
        addSkill(bobJwt, "Design", "EXPERT", "TEACH");
        addSkill(bobJwt, "Python", "BEGINNER", "LEARN");
        addSkill(charlieJwt, "Python", "EXPERT", "TEACH");
        addSkill(charlieJwt, "Java", "BEGINNER", "LEARN");

        mockMvc.perform(get("/matches")
                        .header("Authorization", "Bearer " + aliceJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.directMatches.length()").value(1))
                .andExpect(jsonPath("$.directMatches[0].partnerUsername").value("dave"))
                .andExpect(jsonPath("$.circleMatches.length()").value(1))
                .andExpect(jsonPath("$.circleMatches[0].legs[0].fromUsername").value("alice"))
                .andExpect(jsonPath("$.circleMatches[0].legs[0].toUsername").value("charlie"))
                .andExpect(jsonPath("$.circleMatches[0].legs[1].fromUsername").value("charlie"))
                .andExpect(jsonPath("$.circleMatches[0].legs[1].toUsername").value("bob"))
                .andExpect(jsonPath("$.circleMatches[0].legs[2].fromUsername").value("bob"))
                .andExpect(jsonPath("$.circleMatches[0].legs[2].toUsername").value("alice"));
    }

    @Test
    @DisplayName("Circle lifecycle: strict 3-member visibility, ACTIVE only when ALL 3 accept, decline stops circle")
    void circleProposalAcceptanceVisibilityAndDecline() throws Exception {
        String aliceJwt = registerAndGetToken("alice", "alice@example.com");
        String bobJwt = registerAndGetToken("bob", "bob@example.com");
        String charlieJwt = registerAndGetToken("charlie", "charlie@example.com");
        String strangerJwt = registerAndGetToken("eve", "eve@example.com");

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

        Long aliceId = userRepository.findByUsername("alice").orElseThrow().getId();
        Long bobId = userRepository.findByUsername("bob").orElseThrow().getId();
        Long charlieId = userRepository.findByUsername("charlie").orElseThrow().getId();

        Long aliceJava = addSkill(aliceJwt, "Java", "EXPERT", "TEACH");
        addSkill(aliceJwt, "Design", "BEGINNER", "LEARN");

        Long charliePython = addSkill(charlieJwt, "Python", "EXPERT", "TEACH");
        addSkill(charlieJwt, "Java", "BEGINNER", "LEARN");

        Long bobDesign = addSkill(bobJwt, "Design", "EXPERT", "TEACH");
        addSkill(bobJwt, "Python", "BEGINNER", "LEARN");

        String proposeJson = """
                {
                  "legs": [
                    {"teacherId": %d, "learnerId": %d, "teachSkillId": %d},
                    {"teacherId": %d, "learnerId": %d, "teachSkillId": %d},
                    {"teacherId": %d, "learnerId": %d, "teachSkillId": %d}
                  ]
                }
                """.formatted(
                aliceId, charlieId, aliceJava,
                charlieId, bobId, charliePython,
                bobId, aliceId, bobDesign
        );

        // Stranger cannot propose a circle they aren't in -> 403
        mockMvc.perform(post("/circles")
                        .header("Authorization", "Bearer " + strangerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(proposeJson))
                .andExpect(status().isForbidden());

        // Alice proposes -> PROPOSED (alice ACCEPTED, bob & charlie PENDING)
        Long circleId = ((Number) JsonPath.read(mockMvc.perform(post("/circles")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(proposeJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PROPOSED"))
                .andExpect(jsonPath("$.activatedAt").doesNotExist())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        // Only the 3 members can view; stranger AND ADMIN get 403
        mockMvc.perform(get("/circles/" + circleId).header("Authorization", "Bearer " + aliceJwt))
                .andExpect(status().isOk());
        mockMvc.perform(get("/circles/" + circleId).header("Authorization", "Bearer " + bobJwt))
                .andExpect(status().isOk());
        mockMvc.perform(get("/circles/" + circleId).header("Authorization", "Bearer " + charlieJwt))
                .andExpect(status().isOk());
        mockMvc.perform(get("/circles/" + circleId).header("Authorization", "Bearer " + strangerJwt))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/circles/" + circleId).header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isForbidden());

        // 2nd member (charlie) accepts -> STILL PROPOSED (only 2/3!)
        mockMvc.perform(put("/circles/" + circleId + "/accept")
                        .header("Authorization", "Bearer " + charlieJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PROPOSED"))
                .andExpect(jsonPath("$.activatedAt").doesNotExist());

        // 3rd member (bob) accepts -> NOW ACTIVE (3/3!)
        mockMvc.perform(put("/circles/" + circleId + "/accept")
                        .header("Authorization", "Bearer " + bobJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.activatedAt").exists());

        // Propose a 2nd circle -> bob declines -> DECLINED, charlie cannot accept -> 409
        Long circle2Id = ((Number) JsonPath.read(mockMvc.perform(post("/circles")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(proposeJson))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        mockMvc.perform(put("/circles/" + circle2Id + "/decline")
                        .header("Authorization", "Bearer " + bobJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DECLINED"));

        mockMvc.perform(put("/circles/" + circle2Id + "/accept")
                        .header("Authorization", "Bearer " + charlieJwt))
                .andExpect(status().isConflict());

        // Expired proposal rejects accept -> 409
        Long circle3Id = ((Number) JsonPath.read(mockMvc.perform(post("/circles")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(proposeJson))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();
        Circle c3 = circleRepository.findById(circle3Id).orElseThrow();
        c3.setExpiresAt(LocalDateTime.now().minusMinutes(5));
        circleRepository.save(c3);

        mockMvc.perform(put("/circles/" + circle3Id + "/accept")
                        .header("Authorization", "Bearer " + bobJwt))
                .andExpect(status().isConflict());
    }
}
