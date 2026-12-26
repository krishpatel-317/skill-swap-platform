package com.skillswap.controller;

import com.skillswap.dto.PageResponse;
import com.skillswap.dto.WalletDTO;
import com.skillswap.entity.CreditLedgerEntry;
import com.skillswap.entity.User;
import com.skillswap.repository.UserRepository;
import com.skillswap.service.WalletService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

/**
 * Wallet endpoints — users can ONLY view their own wallet balance and ledger.
 */
@RestController
@RequestMapping("/wallet")
@RequiredArgsConstructor
public class WalletController {

    private static final int BOOST_COST_CREDITS = 2;
    private static final int BOOST_DAYS = 7;

    private final WalletService walletService;
    private final UserRepository userRepository;

    @GetMapping("/me")
    public ResponseEntity<WalletDTO.BalanceResponse> getMyWallet(
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(walletService.getMyWallet(userDetails.getUsername()));
    }

    @GetMapping("/ledger")
    public ResponseEntity<PageResponse<WalletDTO.LedgerEntryResponse>> getMyLedger(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<CreditLedgerEntry> result = walletService.getMyLedger(
                userDetails.getUsername(), page, size);
        return ResponseEntity.ok(
                PageResponse.fromPage(result, WalletDTO.LedgerEntryResponse::fromEntity));
    }

    /**
     * Spend 2 credits to boost your profile visibility for 7 days.
     */
    @PostMapping("/boost")
    @Transactional
    public ResponseEntity<Map<String, Object>> boostProfile(
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        walletService.applyChange(
                user.getId(),
                CreditLedgerEntry.TxType.PROFILE_BOOST,
                -BOOST_COST_CREDITS, 0,
                CreditLedgerEntry.ReferenceType.USER, user.getId(),
                "boost:" + user.getId() + ":" + UUID.randomUUID(),
                "7-day profile boost"
        );

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime base = (user.getBoostUntil() != null && user.getBoostUntil().isAfter(now))
                ? user.getBoostUntil() : now;
        LocalDateTime until = base.plusDays(BOOST_DAYS);
        user.setBoostUntil(until);
        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "message", "Profile boosted for " + BOOST_DAYS + " days!",
                "boostUntil", until.toString()
        ));
    }
}
