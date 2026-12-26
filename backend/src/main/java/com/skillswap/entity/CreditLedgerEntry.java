package com.skillswap.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Immutable (append-only) ledger row documenting every single credit change.
 * Never update or delete rows — always append a new compensating entry.
 */
@Entity
@Table(name = "credit_ledger")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreditLedgerEntry {

    public enum TxType {
        SIGNUP_BONUS,
        PURCHASE,
        FEE_LOCK,
        FEE_RELEASE_TO_TEACHER,
        FEE_REFUND,
        DEPOSIT_LOCK,
        DEPOSIT_REFUND,
        DEPOSIT_FORFEIT_OUT,
        DEPOSIT_FORFEIT_IN,
        MILESTONE_BONUS,
        PROFILE_BOOST,
        PRIORITY_FEE,
        ADMIN_ADJUST
    }

    public enum ReferenceType {
        USER, SESSION, PAYMENT, MILESTONE, DISPUTE, ADMIN
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "wallet_user_id", nullable = false)
    private Long walletUserId;

    @Enumerated(EnumType.STRING)
    @Column(name = "tx_type", nullable = false, length = 30)
    private TxType txType;

    @Column(name = "available_delta", nullable = false)
    private int availableDelta;

    @Column(name = "locked_delta", nullable = false)
    private int lockedDelta;

    @Column(name = "balance_after_available", nullable = false)
    private int balanceAfterAvailable;

    @Column(name = "balance_after_locked", nullable = false)
    private int balanceAfterLocked;

    @Enumerated(EnumType.STRING)
    @Column(name = "reference_type", nullable = false, length = 20)
    private ReferenceType referenceType;

    @Column(name = "reference_id")
    private Long referenceId;

    /** Unique key guaranteeing the exact same event can never credit/debit twice. */
    @Column(name = "idempotency_key", nullable = false, unique = true, length = 120)
    private String idempotencyKey;

    @Column(length = 255)
    private String note;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
