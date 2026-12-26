package com.skillswap.dto;

import com.skillswap.entity.CreditLedgerEntry;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

public class WalletDTO {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class BalanceResponse {
        private Long userId;
        private int availableCredits;
        private int lockedCredits;
        private int totalCredits;
        private long uniqueLearnersTaught;
        private long nextMilestoneIn;
        private LocalDateTime updatedAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class LedgerEntryResponse {
        private Long id;
        private CreditLedgerEntry.TxType txType;
        private int availableDelta;
        private int lockedDelta;
        private int balanceAfterAvailable;
        private int balanceAfterLocked;
        private CreditLedgerEntry.ReferenceType referenceType;
        private Long referenceId;
        private String note;
        private LocalDateTime createdAt;

        public static LedgerEntryResponse fromEntity(CreditLedgerEntry entry) {
            return LedgerEntryResponse.builder()
                    .id(entry.getId())
                    .txType(entry.getTxType())
                    .availableDelta(entry.getAvailableDelta())
                    .lockedDelta(entry.getLockedDelta())
                    .balanceAfterAvailable(entry.getBalanceAfterAvailable())
                    .balanceAfterLocked(entry.getBalanceAfterLocked())
                    .referenceType(entry.getReferenceType())
                    .referenceId(entry.getReferenceId())
                    .note(entry.getNote())
                    .createdAt(entry.getCreatedAt())
                    .build();
        }
    }
}
