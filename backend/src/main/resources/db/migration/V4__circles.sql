-- V4: Three-person learning circles (A teaches B, B teaches C, C teaches A) (Phase 4)

CREATE TABLE circles (
    id           BIGSERIAL   PRIMARY KEY,
    status       VARCHAR(20) NOT NULL DEFAULT 'PROPOSED',
    created_by   BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at   TIMESTAMP   NOT NULL,
    activated_at TIMESTAMP,
    created_at   TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP,
    CONSTRAINT chk_circles_status CHECK (
        status IN ('PROPOSED', 'ACTIVE', 'COMPLETED', 'CANCELLED', 'DECLINED')
    )
);

CREATE TABLE circle_members (
    id              BIGSERIAL   PRIMARY KEY,
    circle_id       BIGINT      NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
    user_id         BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    position        INTEGER     NOT NULL,
    teaches_user_id BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    teach_skill_id  BIGINT      NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    status          VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    responded_at    TIMESTAMP,
    CONSTRAINT uq_circle_user UNIQUE (circle_id, user_id),
    CONSTRAINT uq_circle_pos UNIQUE (circle_id, position),
    CONSTRAINT chk_circle_pos CHECK (position IN (1, 2, 3)),
    CONSTRAINT chk_circle_member_status CHECK (status IN ('PENDING', 'ACCEPTED', 'DECLINED')),
    CONSTRAINT chk_circle_diff_teach CHECK (user_id <> teaches_user_id)
);

CREATE INDEX idx_circles_status ON circles(status);
CREATE INDEX idx_circle_members_user_id ON circle_members(user_id);
CREATE INDEX idx_circle_members_circle_id ON circle_members(circle_id);
