package com.skillswap.repository;

import com.skillswap.entity.CreditLedgerEntry;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CreditLedgerRepository extends JpaRepository<CreditLedgerEntry, Long> {

    Optional<CreditLedgerEntry> findByIdempotencyKey(String idempotencyKey);

    boolean existsByIdempotencyKey(String idempotencyKey);

    Page<CreditLedgerEntry> findByWalletUserIdOrderByCreatedAtDescIdDesc(
            Long walletUserId, Pageable pageable);
}
