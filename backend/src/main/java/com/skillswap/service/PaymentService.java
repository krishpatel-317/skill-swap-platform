package com.skillswap.service;

import com.skillswap.dto.PaymentDTO;
import com.skillswap.entity.CreditLedgerEntry;
import com.skillswap.entity.PaymentOrder;
import com.skillswap.entity.User;
import com.skillswap.repository.PaymentOrderRepository;
import com.skillswap.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class PaymentService {

    // Server is the SINGLE source of truth for prices and credits — never trust client amounts!
    private static final List<PaymentDTO.CreditPack> PACKS = List.of(
            PaymentDTO.CreditPack.builder()
                    .packCode("PACK_5").name("Starter Pack").credits(5).amountPaise(9900).currency("INR").build(),
            PaymentDTO.CreditPack.builder()
                    .packCode("PACK_10").name("Learner Pack").credits(10).amountPaise(17900).currency("INR").build(),
            PaymentDTO.CreditPack.builder()
                    .packCode("PACK_25").name("Mentor Pack").credits(25).amountPaise(39900).currency("INR").build()
    );

    private static final Map<String, PaymentDTO.CreditPack> PACK_MAP = Map.of(
            "PACK_5", PACKS.get(0),
            "PACK_10", PACKS.get(1),
            "PACK_25", PACKS.get(2)
    );

    private final PaymentOrderRepository orderRepository;
    private final UserRepository userRepository;
    private final RazorpayService razorpayService;
    private final WalletService walletService;

    public List<PaymentDTO.CreditPack> listPacks() {
        return PACKS;
    }

    @Transactional
    public PaymentOrder createOrder(String username, String packCode) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));

        String normalizedCode = packCode.trim().toUpperCase();
        PaymentDTO.CreditPack pack = PACK_MAP.get(normalizedCode);
        if (pack == null) {
            throw new IllegalArgumentException("Invalid credit pack: " + packCode);
        }

        String receipt = "u" + user.getId() + "-" + System.currentTimeMillis();
        String rzpOrderId = razorpayService.createOrder(pack.getAmountPaise(), pack.getCurrency(), receipt);

        return orderRepository.save(PaymentOrder.builder()
                .user(user)
                .packCode(pack.getPackCode())
                .creditsToGrant(pack.getCredits())
                .amountPaise(pack.getAmountPaise())
                .currency(pack.getCurrency())
                .razorpayOrderId(rzpOrderId)
                .status(PaymentOrder.PaymentStatus.CREATED)
                .build());
    }

    @Transactional
    public PaymentOrder verifyAndCredit(String username,
                                        String razorpayOrderId,
                                        String razorpayPaymentId,
                                        String razorpaySignature) {
        PaymentOrder order = orderRepository.findByRazorpayOrderIdWithUser(razorpayOrderId.trim())
                .orElseThrow(() -> new IllegalArgumentException("Payment order not found"));

        if (!order.getUser().getUsername().equals(username)) {
            throw new AccessDeniedException("You can only verify your own payment orders");
        }

        // Idempotent retry: already paid -> return cleanly without granting credits again
        if (order.getStatus() == PaymentOrder.PaymentStatus.PAID) {
            return order;
        }

        boolean valid = razorpayService.verifySignature(
                order.getRazorpayOrderId(),
                razorpayPaymentId.trim(),
                razorpaySignature
        );
        if (!valid) {
            throw new IllegalArgumentException("Invalid payment signature");
        }

        order.setStatus(PaymentOrder.PaymentStatus.PAID);
        order.setRazorpayPaymentId(razorpayPaymentId.trim());
        order.setRazorpaySignature(razorpaySignature.trim().toLowerCase());
        order.setVerifiedAt(LocalDateTime.now());
        orderRepository.save(order);

        walletService.creditAvailable(
                order.getUser().getId(),
                order.getCreditsToGrant(),
                CreditLedgerEntry.TxType.PURCHASE,
                CreditLedgerEntry.ReferenceType.PAYMENT,
                order.getId(),
                "razorpay:" + razorpayPaymentId.trim(),
                "Purchased " + order.getCreditsToGrant() + " credits (" + order.getPackCode() + ")"
        );

        return order;
    }

    @Transactional(readOnly = true)
    public List<PaymentOrder> getMyOrders(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));
        return orderRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
    }
}
