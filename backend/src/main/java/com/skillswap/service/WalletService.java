package com.skillswap.service;

import com.skillswap.dto.WalletDTO;
import com.skillswap.entity.CreditLedgerEntry;
import com.skillswap.entity.CreditLedgerEntry.ReferenceType;
import com.skillswap.entity.CreditLedgerEntry.TxType;
import com.skillswap.entity.TeachingMilestone;
import com.skillswap.entity.User;
import com.skillswap.entity.Wallet;
import com.skillswap.repository.CreditLedgerRepository;
import com.skillswap.repository.TeachingMilestoneRepository;
import com.skillswap.repository.UserRepository;
import com.skillswap.repository.WalletRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.Optional;

/**
 * Single source of truth for ALL credit movements.
 *
 * Golden rules enforced here:
 * 1) Never edit a wallet balance without writing a matching credit_ledger row.
 * 2) Always lock the wallet row (SELECT ... FOR UPDATE) before checking/changing balance.
 * 3) When locking multiple wallets, always lock in ascending userId order (prevents deadlocks).
 * 4) Every movement has a unique idempotencyKey so retries/double-clicks can never double-charge or double-pay.
 * 5) Balances can never go negative (checked here AND enforced by PostgreSQL CHECK constraints).
 */
@Service
@RequiredArgsConstructor
public class WalletService {

    public static final int SIGNUP_BONUS_CREDITS = 3;
    public static final int MILESTONE_INTERVAL = 5;
    public static final int MILESTONE_BONUS_CREDITS = 2;
    private static final int MAX_PAGE_SIZE = 50;

    private final WalletRepository walletRepository;
    private final CreditLedgerRepository ledgerRepository;
    private final TeachingMilestoneRepository milestoneRepository;
    private final UserRepository userRepository;

    @Transactional
    public Wallet createWalletIfMissing(User user) {
        return walletRepository.findById(user.getId())
                .orElseGet(() -> walletRepository.save(
                        Wallet.builder()
                                .user(user)
                                .availableCredits(0)
                                .lockedCredits(0)
                                .build()
                ));
    }

    /**
     * Locks multiple wallets strictly in ascending userId order to avoid deadlocks.
     */
    @Transactional
    public void lockWalletsInOrder(Long... userIds) {
        Long[] sortedDistinct = Arrays.stream(userIds)
                .distinct()
                .sorted()
                .toArray(Long[]::new);

        for (Long userId : sortedDistinct) {
            walletRepository.findByIdForUpdate(userId)
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Wallet not found for user ID: " + userId));
        }
    }

    /**
     * Core atomic mutation. Every credit rule builds on this method.
     */
    @Transactional
    public CreditLedgerEntry applyChange(Long userId,
                                         TxType txType,
                                         int availableDelta,
                                         int lockedDelta,
                                         ReferenceType referenceType,
                                         Long referenceId,
                                         String idempotencyKey,
                                         String note) {

        Optional<CreditLedgerEntry> existing = ledgerRepository.findByIdempotencyKey(idempotencyKey);
        if (existing.isPresent()) {
            return existing.get();
        }

        Wallet wallet = walletRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Wallet not found for user ID: " + userId));

        int newAvailable = wallet.getAvailableCredits() + availableDelta;
        int newLocked = wallet.getLockedCredits() + lockedDelta;

        if (newAvailable < 0) {
            throw new IllegalStateException("Insufficient available credits");
        }
        if (newLocked < 0) {
            throw new IllegalStateException("Insufficient locked credits");
        }

        wallet.setAvailableCredits(newAvailable);
        wallet.setLockedCredits(newLocked);
        walletRepository.save(wallet);

        CreditLedgerEntry entry = CreditLedgerEntry.builder()
                .walletUserId(userId)
                .txType(txType)
                .availableDelta(availableDelta)
                .lockedDelta(lockedDelta)
                .balanceAfterAvailable(newAvailable)
                .balanceAfterLocked(newLocked)
                .referenceType(referenceType)
                .referenceId(referenceId)
                .idempotencyKey(idempotencyKey)
                .note(note)
                .build();

        return ledgerRepository.save(entry);
    }

    /**
     * Grants +3 credits after email verification — strictly ONCE per user forever.
     */
    @Transactional
    public boolean grantSignupBonusIfEligible(Long userId) {
        String key = "signup-bonus:" + userId;
        if (ledgerRepository.existsByIdempotencyKey(key)) {
            return false;
        }
        applyChange(
                userId,
                TxType.SIGNUP_BONUS,
                SIGNUP_BONUS_CREDITS,
                0,
                ReferenceType.USER,
                userId,
                key,
                "Welcome bonus after verifying email"
        );
        return true;
    }

    /**
     * Moves credits from available -> locked (escrow).
     */
    @Transactional
    public CreditLedgerEntry lockCredits(Long userId, int amount, TxType txType,
                                         ReferenceType refType, Long refId,
                                         String idempotencyKey, String note) {
        if (amount <= 0) {
            throw new IllegalArgumentException("Lock amount must be positive");
        }
        return applyChange(userId, txType, -amount, amount, refType, refId, idempotencyKey, note);
    }

    /**
     * Moves credits from locked -> available (refund back to same user).
     */
    @Transactional
    public CreditLedgerEntry refundLockedCredits(Long userId, int amount, TxType txType,
                                                 ReferenceType refType, Long refId,
                                                 String idempotencyKey, String note) {
        if (amount <= 0) {
            throw new IllegalArgumentException("Refund amount must be positive");
        }
        return applyChange(userId, txType, amount, -amount, refType, refId, idempotencyKey, note);
    }

    /**
     * Transfers locked credits from one user to another user's available balance (fee payout or forfeited deposit).
     */
    @Transactional
    public void transferLockedToAvailable(Long fromUserId, Long toUserId, int amount,
                                          TxType outType, TxType inType,
                                          ReferenceType refType, Long refId,
                                          String baseIdempotencyKey, String note) {
        if (amount <= 0) {
            throw new IllegalArgumentException("Transfer amount must be positive");
        }
        lockWalletsInOrder(fromUserId, toUserId);
        applyChange(fromUserId, outType, 0, -amount, refType, refId,
                baseIdempotencyKey + ":out", note);
        applyChange(toUserId, inType, amount, 0, refType, refId,
                baseIdempotencyKey + ":in", note);
    }

    /**
     * Adds fresh credits to available balance (e.g. Razorpay purchase or bonus).
     */
    @Transactional
    public CreditLedgerEntry creditAvailable(Long userId, int amount, TxType txType,
                                             ReferenceType refType, Long refId,
                                             String idempotencyKey, String note) {
        if (amount <= 0) {
            throw new IllegalArgumentException("Credit amount must be positive");
        }
        return applyChange(userId, txType, amount, 0, refType, refId, idempotencyKey, note);
    }

    /**
     * Tracks distinct learners taught. Every 5 unique learners earns +2 bonus credits (idempotent).
     */
    @Transactional
    public boolean recordTeachingMilestoneAndMaybeReward(Long teacherId, Long learnerId, Long sessionId) {
        if (teacherId.equals(learnerId)) {
            return false;
        }
        if (milestoneRepository.existsByTeacherIdAndLearnerId(teacherId, learnerId)) {
            return false;
        }

        milestoneRepository.save(TeachingMilestone.builder()
                .teacherId(teacherId)
                .learnerId(learnerId)
                .firstSessionId(sessionId)
                .build());

        long uniqueLearners = milestoneRepository.countByTeacherId(teacherId);
        if (uniqueLearners > 0 && uniqueLearners % MILESTONE_INTERVAL == 0) {
            String key = "milestone:" + teacherId + ":" + uniqueLearners;
            creditAvailable(
                    teacherId,
                    MILESTONE_BONUS_CREDITS,
                    TxType.MILESTONE_BONUS,
                    ReferenceType.MILESTONE,
                    sessionId,
                    key,
                    "Bonus for teaching " + uniqueLearners + " different learners"
            );
            return true;
        }
        return false;
    }

    @Transactional(readOnly = true)
    public WalletDTO.BalanceResponse getMyWallet(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));
        Wallet wallet = walletRepository.findById(user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Wallet not found for user: " + username));
        long unique = milestoneRepository.countByTeacherId(user.getId());
        long remainder = unique % MILESTONE_INTERVAL;
        long nextIn = MILESTONE_INTERVAL - remainder;

        return WalletDTO.BalanceResponse.builder()
                .userId(user.getId())
                .availableCredits(wallet.getAvailableCredits())
                .lockedCredits(wallet.getLockedCredits())
                .totalCredits(wallet.getAvailableCredits() + wallet.getLockedCredits())
                .uniqueLearnersTaught(unique)
                .nextMilestoneIn(nextIn)
                .updatedAt(wallet.getUpdatedAt())
                .build();
    }

    @Transactional(readOnly = true)
    public Page<CreditLedgerEntry> getMyLedger(String username, int page, int size) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        return ledgerRepository.findByWalletUserIdOrderByCreatedAtDescIdDesc(
                user.getId(), PageRequest.of(safePage, safeSize));
    }
}
