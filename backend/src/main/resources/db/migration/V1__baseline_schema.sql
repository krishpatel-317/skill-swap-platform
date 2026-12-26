-- V1: Baseline PostgreSQL schema for SkillSwap Platform (Phase 1)
-- Fixes applied from day 1:
--   - reviews allows BOTH participants to review once each: UNIQUE (swap_request_id, reviewer_id)
--   - swap_requests prevents self-swaps: CHECK (sender_id <> receiver_id)
--   - skills prevents duplicates per owner: UNIQUE (user_id, name)

CREATE TABLE users (
    id          BIGSERIAL PRIMARY KEY,
    username    VARCHAR(50)  NOT NULL UNIQUE,
    email       VARCHAR(255) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    bio         VARCHAR(500),
    role        VARCHAR(20)  NOT NULL DEFAULT 'USER',
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_users_role CHECK (role IN ('USER', 'ADMIN'))
);

CREATE TABLE skills (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(120) NOT NULL,
    description VARCHAR(500),
    level       VARCHAR(20)  NOT NULL,
    user_id     BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_skills_owner_name UNIQUE (user_id, name),
    CONSTRAINT chk_skills_level CHECK (level IN ('BEGINNER', 'INTERMEDIATE', 'EXPERT'))
);

CREATE TABLE swap_requests (
    id                 BIGSERIAL PRIMARY KEY,
    message            VARCHAR(1000) NOT NULL,
    status             VARCHAR(20)   NOT NULL DEFAULT 'PENDING',
    sender_id          BIGINT        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    receiver_id        BIGINT        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    offered_skill_id   BIGINT        NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    requested_skill_id BIGINT        NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    created_at         TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP,
    CONSTRAINT chk_swap_different_users CHECK (sender_id <> receiver_id),
    CONSTRAINT chk_swap_status CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED'))
);

CREATE TABLE reviews (
    id              BIGSERIAL PRIMARY KEY,
    rating          INTEGER       NOT NULL,
    comment         VARCHAR(1000),
    swap_request_id BIGINT        NOT NULL REFERENCES swap_requests(id) ON DELETE CASCADE,
    reviewer_id     BIGINT        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reviewee_id     BIGINT        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_reviews_swap_reviewer UNIQUE (swap_request_id, reviewer_id),
    CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT chk_reviews_different_users CHECK (reviewer_id <> reviewee_id)
);

CREATE INDEX idx_skills_user_id ON skills(user_id);
CREATE INDEX idx_swap_requests_sender_id ON swap_requests(sender_id);
CREATE INDEX idx_swap_requests_receiver_id ON swap_requests(receiver_id);
CREATE INDEX idx_reviews_reviewee_id ON reviews(reviewee_id);

