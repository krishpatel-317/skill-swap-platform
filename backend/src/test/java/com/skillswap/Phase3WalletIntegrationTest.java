package com.skillswap;

import com.jayway.jsonpath.JsonPath;
import com.skillswap.entity.CreditLedgerEntry;
import com.skillswap.entity.User;
import com.skillswap.entity.Wallet;
import com.skillswap.repository.*;
import com.skillswap.service.EmailVerificationService;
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

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase3WalletIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private WalletRepository walletRepository;
    @Autowired private CreditLedgerRepository ledgerRepository;
    @Autowired private TeachingMilestoneRepository milestoneRepository;
    @Autowired private EmailVerificationTokenRepository tokenRepository;
    @Autowired private EmailVerificationService emailVerificationService;
    @Autowired private WalletService walletService;

    @BeforeEach
    void cleanDb() {
        milestoneRepository.deleteAll();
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

    @Test
    @DisplayName("Signup bonus: 0 before verification, +3 after, strictly once even on email change")
    void signupBonusOnlyOnceAfterVerification() throws Exception {
        mockMvc.perform(get("/wallet/me")).andExpect(status().isUnauthorized());

        String jwt = registerAndGetToken("alice", "alice@example.com");
        User alice = userRepository.findByUsername("alice").orElseThrow();

        // Before verification -> 0 credits
        mockMvc.perform(get("/wallet/me")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableCredits").value(0))
                .andExpect(jsonPath("$.lockedCredits").value(0));

        // Verify email -> +3 credits
        String token1 = emailVerificationService.createAndSendToken(alice);
        mockMvc.perform(post("/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s"}
                                """.formatted(token1)))
                .andExpect(status().isOk());

        mockMvc.perform(get("/wallet/me")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableCredits").value(3))
                .andExpect(jsonPath("$.lockedCredits").value(0));

        // Change email -> emailVerified resets to false
        mockMvc.perform(put("/users/" + alice.getId())
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "alice",
                                  "email": "alice2@example.com"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.emailVerified").value(false));

        // Re-verify new email -> MUST NOT grant another +3
        String token2 = emailVerificationService.createAndSendToken(
                userRepository.findByUsername("alice").orElseThrow());
        mockMvc.perform(post("/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s"}
                                """.formatted(token2)))
                .andExpect(status().isOk());

        mockMvc.perform(get("/wallet/me")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableCredits").value(3));

        mockMvc.perform(get("/wallet/ledger")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].txType").value("SIGNUP_BONUS"))
                .andExpect(jsonPath("$.content[0].availableDelta").value(3));
    }

    @Test
    @DisplayName("Negative balance blocked & duplicate idempotencyKey applied only once")
    void noNegativeBalanceAndIdempotency() throws Exception {
        registerAndGetToken("bob", "bob@example.com");
        User bob = userRepository.findByUsername("bob").orElseThrow();
        walletService.grantSignupBonusIfEligible(bob.getId());

        // Same idempotencyKey called twice -> only +3 once
        assertThat(walletService.grantSignupBonusIfEligible(bob.getId())).isFalse();

        // Locking 4 when available is 3 -> rejected, balance unchanged
        assertThatThrownBy(() -> walletService.lockCredits(
                bob.getId(), 4,
                CreditLedgerEntry.TxType.DEPOSIT_LOCK,
                CreditLedgerEntry.ReferenceType.SESSION,
                99L,
                "lock-too-much",
                "Should fail"
        )).isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Insufficient");

        Wallet after = walletRepository.findById(bob.getId()).orElseThrow();
        assertThat(after.getAvailableCredits()).isEqualTo(3);
        assertThat(after.getLockedCredits()).isEqualTo(0);

        // Calling same creditAvailable key twice -> applied only once
        walletService.creditAvailable(
                bob.getId(), 5,
                CreditLedgerEntry.TxType.PURCHASE,
                CreditLedgerEntry.ReferenceType.PAYMENT,
                1L,
                "pay:abc",
                "Test pack"
        );
        walletService.creditAvailable(
                bob.getId(), 5,
                CreditLedgerEntry.TxType.PURCHASE,
                CreditLedgerEntry.ReferenceType.PAYMENT,
                1L,
                "pay:abc",
                "Duplicate retry"
        );
        assertThat(walletRepository.findById(bob.getId()).orElseThrow().getAvailableCredits())
                .isEqualTo(8);
    }

    @Test
    @DisplayName("Concurrency: 10 threads try to lock 2 credits from balance 3 -> EXACTLY 1 succeeds")
    void concurrentDoubleSpendPrevented() throws Exception {
        registerAndGetToken("charlie", "charlie@example.com");
        User charlie = userRepository.findByUsername("charlie").orElseThrow();
        walletService.grantSignupBonusIfEligible(charlie.getId()); // available = 3

        int threads = 10;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch ready = new CountDownLatch(threads);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger succeeded = new AtomicInteger();
        AtomicInteger failed = new AtomicInteger();

        List<Future<?>> futures = new ArrayList<>();
        for (int i = 0; i < threads; i++) {
            final int attempt = i;
            futures.add(pool.submit(() -> {
                ready.countDown();
                try {
                    start.await();
                    walletService.lockCredits(
                            charlie.getId(), 2,
                            CreditLedgerEntry.TxType.FEE_LOCK,
                            CreditLedgerEntry.ReferenceType.SESSION,
                            (long) attempt,
                            "concurrent-lock:" + attempt,
                            "Race attempt " + attempt
                    );
                    succeeded.incrementAndGet();
                } catch (Exception e) {
                    failed.incrementAndGet();
                }
            }));
        }

        ready.await(5, TimeUnit.SECONDS);
        start.countDown();
        for (Future<?> f : futures) {
            f.get(10, TimeUnit.SECONDS);
        }
        pool.shutdown();

        assertThat(succeeded.get()).isEqualTo(1);
        assertThat(failed.get()).isEqualTo(9);

        Wallet wallet = walletRepository.findById(charlie.getId()).orElseThrow();
        assertThat(wallet.getAvailableCredits()).isEqualTo(1);
        assertThat(wallet.getLockedCredits()).isEqualTo(2);
    }

    @Test
    @DisplayName("Milestone bonus: +2 credits after 5 DISTINCT learners; repeats don't count")
    void milestoneBonusForFiveUniqueLearners() throws Exception {
        registerAndGetToken("teacher", "teacher@example.com");
        User teacher = userRepository.findByUsername("teacher").orElseThrow();

        List<Long> learnerIds = new ArrayList<>();
        for (int i = 1; i <= 5; i++) {
            registerAndGetToken("learner" + i, "l" + i + "@example.com");
            learnerIds.add(userRepository.findByUsername("learner" + i).orElseThrow().getId());
        }

        // First 4 unique learners + repeat learner1 -> no bonus yet
        assertThat(walletService.recordTeachingMilestoneAndMaybeReward(teacher.getId(), learnerIds.get(0), 1L)).isFalse();
        assertThat(walletService.recordTeachingMilestoneAndMaybeReward(teacher.getId(), learnerIds.get(0), 2L)).isFalse();
        assertThat(walletService.recordTeachingMilestoneAndMaybeReward(teacher.getId(), learnerIds.get(1), 3L)).isFalse();
        assertThat(walletService.recordTeachingMilestoneAndMaybeReward(teacher.getId(), learnerIds.get(2), 4L)).isFalse();
        assertThat(walletService.recordTeachingMilestoneAndMaybeReward(teacher.getId(), learnerIds.get(3), 5L)).isFalse();
        assertThat(walletRepository.findById(teacher.getId()).orElseThrow().getAvailableCredits()).isEqualTo(0);

        // 5th distinct learner -> +2 bonus!
        assertThat(walletService.recordTeachingMilestoneAndMaybeReward(teacher.getId(), learnerIds.get(4), 6L)).isTrue();
        assertThat(walletRepository.findById(teacher.getId()).orElseThrow().getAvailableCredits()).isEqualTo(2);

        // Repeating learner5 again does NOT grant another bonus
        assertThat(walletService.recordTeachingMilestoneAndMaybeReward(teacher.getId(), learnerIds.get(4), 7L)).isFalse();
        assertThat(walletRepository.findById(teacher.getId()).orElseThrow().getAvailableCredits()).isEqualTo(2);
    }
}
