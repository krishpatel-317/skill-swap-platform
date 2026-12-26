-- V3: Credit wallets, append-only transaction ledger, and teaching milestones (Phase 3)

CREATE TABLE wallets (
    user_id           BIGINT    PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    available_credits INTEGER   NOT NULL DEFAULT 0,
    locked_credits    INTEGER   NOT NULL DEFAULT 0,
    version           BIGINT    NOT NULL DEFAULT 0,
    updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_wallets_available_nonneg CHECK (available_credits >= 0),
    CONSTRAINT chk_wallets_locked_nonneg CHECK (locked_credits >= 0)
);

-- Ensure any users created before V3 automatically get a wallet
INSERT INTO wallets (user_id, available_credits, locked_credits, version)
SELECT id, 0, 0, 0 FROM users
WHERE id NOT IN (SELECT user_id FROM wallets);

-- Append-only ledger: never UPDATE or DELETE rows in application code
CREATE TABLE credit_ledger (
    id                      BIGSERIAL    PRIMARY KEY,
    wallet_user_id          BIGINT       NOT NULL REFERENCES wallets(user_id) ON DELETE CASCADE,
    tx_type                 VARCHAR(30)  NOT NULL,
    available_delta         INTEGER      NOT NULL,
    locked_delta            INTEGER      NOT NULL,
    balance_after_available INTEGER      NOT NULL,
    balance_after_locked    INTEGER      NOT NULL,
    reference_type          VARCHAR(20)  NOT NULL,
    reference_id            BIGINT,
    idempotency_key         VARCHAR(120) NOT NULL UNIQUE,
    note                    VARCHAR(255),
    created_at              TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_ledger_after_nonneg CHECK (balance_after_available >= 0 AND balance_after_locked >= 0),
    CONSTRAINT chk_ledger_tx_type CHECK (tx_type IN (
        'SIGNUP_BONUS',
        'PURCHASE',
        'FEE_LOCK',
        'FEE_RELEASE_TO_TEACHER',
        'FEE_REFUND',
        'DEPOSIT_LOCK',
        'DEPOSIT_REFUND',
        'DEPOSIT_FORFEIT_OUT',
        'DEPOSIT_FORFEIT_IN',
        'MILESTONE_BONUS',
        'ADMIN_ADJUST'
    )),
    CONSTRAINT chk_ledger_ref_type CHECK (reference_type IN (
        'USER', 'SESSION', 'PAYMENT', 'MILESTONE', 'DISPUTE', 'ADMIN'
    ))
);

CREATE INDEX idx_credit_ledger_wallet_created ON credit_ledger(wallet_user_id, created_at DESC);

-- Tracks unique learners taught per teacher for the "+2 per 5 different learners" bonus
CREATE TABLE teaching_milestones (
    teacher_id       BIGINT    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    learner_id       BIGINT    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    first_session_id BIGINT,
    counted_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (teacher_id, learner_id),
    CONSTRAINT chk_milestone_diff_users CHECK (teacher_id <> learner_id)
);

CREATE INDEX idx_teaching_milestones_teacher ON teaching_milestones(teacher_id);
