-- V8: Group classes, profile boost, notifications, and session chat (Phase 10)

ALTER TABLE users ADD COLUMN boost_until TIMESTAMP;

-- Expand allowed ledger transaction types for boost & priority booking
ALTER TABLE credit_ledger DROP CONSTRAINT chk_ledger_tx_type;
ALTER TABLE credit_ledger ADD CONSTRAINT chk_ledger_tx_type CHECK (tx_type IN (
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
    'PROFILE_BOOST',
    'PRIORITY_FEE',
    'ADMIN_ADJUST'
));

-- Group classes (max 5 learners; teacher needs >= 5 completed sessions AND >= 4.5 rating)
CREATE TABLE group_classes (
    id               BIGSERIAL    PRIMARY KEY,
    teacher_id       BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill_id         BIGINT       NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    title            VARCHAR(150) NOT NULL,
    description      VARCHAR(1000),
    scheduled_at     TIMESTAMP    NOT NULL,
    duration_minutes INTEGER      NOT NULL DEFAULT 60,
    meeting_link     VARCHAR(500),
    max_learners     INTEGER      NOT NULL DEFAULT 5,
    status           VARCHAR(20)  NOT NULL DEFAULT 'OPEN',
    created_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_gc_max_learners CHECK (max_learners BETWEEN 1 AND 5),
    CONSTRAINT chk_gc_status CHECK (status IN ('OPEN', 'FULL', 'COMPLETED', 'CANCELLED'))
);

CREATE TABLE group_class_enrollments (
    id          BIGSERIAL PRIMARY KEY,
    class_id    BIGINT    NOT NULL REFERENCES group_classes(id) ON DELETE CASCADE,
    learner_id  BIGINT    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    priority    BOOLEAN   NOT NULL DEFAULT FALSE,
    enrolled_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_gc_enroll UNIQUE (class_id, learner_id)
);

-- In-app notifications
CREATE TABLE notifications (
    id         BIGSERIAL    PRIMARY KEY,
    user_id    BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type       VARCHAR(30)  NOT NULL,
    title      VARCHAR(150) NOT NULL,
    message    VARCHAR(500) NOT NULL,
    is_read    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Persistent chat messages scoped to a session
CREATE TABLE chat_messages (
    id         BIGSERIAL     PRIMARY KEY,
    session_id BIGINT        NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    sender_id  BIGINT        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content    VARCHAR(1000) NOT NULL,
    created_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_gc_teacher ON group_classes(teacher_id);
CREATE INDEX idx_gc_enroll_class ON group_class_enrollments(class_id);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX idx_chat_session ON chat_messages(session_id, created_at ASC);
