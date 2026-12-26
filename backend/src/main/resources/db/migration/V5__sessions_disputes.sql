-- V5: Sessions, goals (2-3 per session), completion confirmations, and disputes (Phase 5)

CREATE TABLE sessions (
    id               BIGSERIAL    PRIMARY KEY,
    session_type     VARCHAR(20)  NOT NULL,
    swap_request_id  BIGINT       REFERENCES swap_requests(id) ON DELETE SET NULL,
    circle_id        BIGINT       REFERENCES circles(id) ON DELETE SET NULL,
    skill_id         BIGINT       NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    teacher_id       BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    learner_id       BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scheduled_at     TIMESTAMP    NOT NULL,
    duration_minutes INTEGER      NOT NULL DEFAULT 60,
    meeting_link     VARCHAR(500),
    status           VARCHAR(20)  NOT NULL DEFAULT 'REQUESTED',
    fee_amount       INTEGER      NOT NULL DEFAULT 0,
    deposit_per_user INTEGER      NOT NULL DEFAULT 1,
    learner_locked   BOOLEAN      NOT NULL DEFAULT FALSE,
    teacher_locked   BOOLEAN      NOT NULL DEFAULT FALSE,
    auto_complete_at TIMESTAMP,
    cancelled_by_id  BIGINT       REFERENCES users(id) ON DELETE SET NULL,
    cancel_reason    VARCHAR(500),
    completed_at     TIMESTAMP,
    created_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP,
    CONSTRAINT chk_session_type CHECK (session_type IN ('ONE_WAY', 'DIRECT_SWAP', 'CIRCLE')),
    CONSTRAINT chk_session_status CHECK (status IN ('REQUESTED', 'ACCEPTED', 'COMPLETED', 'CANCELLED', 'DISPUTED')),
    CONSTRAINT chk_session_diff_users CHECK (teacher_id <> learner_id),
    CONSTRAINT chk_session_fee_nonneg CHECK (fee_amount >= 0),
    CONSTRAINT chk_session_deposit_nonneg CHECK (deposit_per_user >= 0),
    CONSTRAINT chk_session_duration CHECK (duration_minutes BETWEEN 15 AND 240)
);

CREATE TABLE session_goals (
    id         BIGSERIAL    PRIMARY KEY,
    session_id BIGINT       NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    goal_text  VARCHAR(255) NOT NULL,
    is_done    BOOLEAN      NOT NULL DEFAULT FALSE,
    sort_order INTEGER      NOT NULL DEFAULT 1
);

CREATE TABLE session_confirmations (
    id           BIGSERIAL PRIMARY KEY,
    session_id   BIGINT    NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    user_id      BIGINT    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    confirmed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_session_confirm_user UNIQUE (session_id, user_id)
);

CREATE TABLE session_disputes (
    id           BIGSERIAL     PRIMARY KEY,
    session_id   BIGINT        NOT NULL UNIQUE REFERENCES sessions(id) ON DELETE CASCADE,
    raised_by_id BIGINT        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason       VARCHAR(1000) NOT NULL,
    status       VARCHAR(20)   NOT NULL DEFAULT 'OPEN',
    resolution   VARCHAR(30),
    admin_id     BIGINT        REFERENCES users(id) ON DELETE SET NULL,
    admin_notes  VARCHAR(1000),
    resolved_at  TIMESTAMP,
    created_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_dispute_status CHECK (status IN ('OPEN', 'RESOLVED')),
    CONSTRAINT chk_dispute_resolution CHECK (
        resolution IS NULL OR resolution IN (
            'COMPLETE_NORMAL', 'REFUND_ALL', 'PENALIZE_TEACHER', 'PENALIZE_LEARNER'
        )
    )
);

CREATE INDEX idx_sessions_teacher ON sessions(teacher_id);
CREATE INDEX idx_sessions_learner ON sessions(learner_id);
CREATE INDEX idx_sessions_status_auto ON sessions(status, auto_complete_at);
CREATE INDEX idx_disputes_status ON session_disputes(status);
