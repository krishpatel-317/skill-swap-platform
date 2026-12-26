package com.skillswap.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Holds a user's current credit balances.
 *
 * Two buckets:
 * - availableCredits: free to spend or lock in new sessions.
 * - lockedCredits: held in escrow for active sessions (deposits/fees).
 *
 * Safety layers against negative balance / double spending:
 * 1) Pessimistic row lock (SELECT ... FOR UPDATE) inside WalletService.
 * 2) @Version optimistic lock fallback.
 * 3) Database CHECK (available_credits >= 0 AND locked_credits >= 0).
 */
@Entity
@Table(name = "wallets")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Wallet {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @OneToOne(fetch = FetchType.LAZY)
    @MapsId
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "available_credits", nullable = false)
    @Builder.Default
    private int availableCredits = 0;

    @Column(name = "locked_credits", nullable = false)
    @Builder.Default
    private int lockedCredits = 0;

    @Version
    @Column(nullable = false)
    @Builder.Default
    private long version = 0L;

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    @PrePersist
    public void touch() {
        this.updatedAt = LocalDateTime.now();
    }
}
