package com.skillswap;

import com.jayway.jsonpath.JsonPath;
import com.skillswap.entity.User;
import com.skillswap.repository.*;
import com.skillswap.service.RazorpayService;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase7PaymentsTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private PaymentOrderRepository orderRepository;
    @Autowired private WalletRepository walletRepository;
    @Autowired private CreditLedgerRepository ledgerRepository;
    @Autowired private EmailVerificationTokenRepository tokenRepository;
    @Autowired private RazorpayService razorpayService;

    @BeforeEach
    void cleanDb() {
        orderRepository.deleteAll();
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
    @DisplayName("Razorpay flow: server-side prices, invalid sig rejected, valid sig credits once, ownership enforced")
    void razorpayOrderVerifyAndIdempotency() throws Exception {
        String aliceJwt = registerAndGetToken("alice", "alice@example.com");
        String bobJwt = registerAndGetToken("bob", "bob@example.com");
        User alice = userRepository.findByUsername("alice").orElseThrow();

        // Packs list returns authoritative prices
        mockMvc.perform(get("/payments/packs")
                        .header("Authorization", "Bearer " + aliceJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[1].packCode").value("PACK_10"))
                .andExpect(jsonPath("$[1].credits").value(10))
                .andExpect(jsonPath("$[1].amountPaise").value(17900));

        // Even if client tries sending fake amountPaise/creditsToGrant, server ignores them!
        String orderId = JsonPath.read(mockMvc.perform(post("/payments/orders")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "packCode": "PACK_10",
                                  "amountPaise": 1,
                                  "creditsToGrant": 9999
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.creditsToGrant").value(10))
                .andExpect(jsonPath("$.amountPaise").value(17900))
                .andExpect(jsonPath("$.status").value("CREATED"))
                .andReturn().getResponse().getContentAsString(), "$.razorpayOrderId");

        // Invalid signature -> 400, 0 credits granted
        mockMvc.perform(post("/payments/verify")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "razorpayOrderId": "%s",
                                  "razorpayPaymentId": "pay_fake_001",
                                  "razorpaySignature": "deadbeef"
                                }
                                """.formatted(orderId)))
                .andExpect(status().isBadRequest());

        assertThat(walletRepository.findById(alice.getId()).orElseThrow().getAvailableCredits()).isEqualTo(0);

        // Compute valid HMAC-SHA256 signature
        String paymentId = "pay_test_12345";
        String validSig = razorpayService.computeSignature(orderId, paymentId);

        // Bob cannot verify Alice's order -> 403
        mockMvc.perform(post("/payments/verify")
                        .header("Authorization", "Bearer " + bobJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "razorpayOrderId": "%s",
                                  "razorpayPaymentId": "%s",
                                  "razorpaySignature": "%s"
                                }
                                """.formatted(orderId, paymentId, validSig)))
                .andExpect(status().isForbidden());

        // Alice verifies with valid signature -> PAID & +10 credits
        mockMvc.perform(post("/payments/verify")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "razorpayOrderId": "%s",
                                  "razorpayPaymentId": "%s",
                                  "razorpaySignature": "%s"
                                }
                                """.formatted(orderId, paymentId, validSig)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PAID"))
                .andExpect(jsonPath("$.razorpayPaymentId").value(paymentId));

        assertThat(walletRepository.findById(alice.getId()).orElseThrow().getAvailableCredits()).isEqualTo(10);

        // Duplicate retry -> idempotent, still 10 credits (NOT 20!)
        mockMvc.perform(post("/payments/verify")
                        .header("Authorization", "Bearer " + aliceJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "razorpayOrderId": "%s",
                                  "razorpayPaymentId": "%s",
                                  "razorpaySignature": "%s"
                                }
                                """.formatted(orderId, paymentId, validSig)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PAID"));

        assertThat(walletRepository.findById(alice.getId()).orElseThrow().getAvailableCredits()).isEqualTo(10);
    }
}
