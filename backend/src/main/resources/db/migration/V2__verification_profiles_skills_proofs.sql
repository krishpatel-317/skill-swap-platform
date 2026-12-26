-- V2: Email verification, richer user profiles, TEACH/LEARN skills, and skill proof links (Phase 2)

-- 1. Enrich users table
ALTER TABLE users ADD COLUMN display_name          VARCHAR(100);
ALTER TABLE users ADD COLUMN avatar_url            VARCHAR(500);
ALTER TABLE users ADD COLUMN timezone              VARCHAR(64);
ALTER TABLE users ADD COLUMN languages             VARCHAR(255);
ALTER TABLE users ADD COLUMN email_verified        BOOLEAN       NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN email_verified_at     TIMESTAMP;
ALTER TABLE users ADD COLUMN passport_public       BOOLEAN       NOT NULL DEFAULT TRUE;
ALTER TABLE users ADD COLUMN avg_rating            NUMERIC(3, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE users ADD COLUMN review_count          INTEGER       NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN completed_teach_count INTEGER       NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN updated_at            TIMESTAMP;

-- 2. Email verification tokens (only SHA-256 hash stored, never the raw token!)
CREATE TABLE email_verification_tokens (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(64) NOT NULL UNIQUE,
    expires_at  TIMESTAMP   NOT NULL,
    used_at     TIMESTAMP,
    created_at  TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_email_tokens_user_id ON email_verification_tokens(user_id);

-- 3. Extend skills table with TEACH / LEARN intent, category, display_name, active flag
ALTER TABLE skills ADD COLUMN display_name VARCHAR(120);
ALTER TABLE skills ADD COLUMN category     VARCHAR(80);
ALTER TABLE skills ADD COLUMN intent       VARCHAR(10) NOT NULL DEFAULT 'TEACH';
ALTER TABLE skills ADD COLUMN active       BOOLEAN     NOT NULL DEFAULT TRUE;

UPDATE skills SET display_name = name WHERE display_name IS NULL;

ALTER TABLE skills DROP CONSTRAINT uq_skills_owner_name;
ALTER TABLE skills ADD CONSTRAINT uq_skills_owner_name_intent UNIQUE (user_id, name, intent);
ALTER TABLE skills ADD CONSTRAINT chk_skills_intent CHECK (intent IN ('TEACH', 'LEARN'));

CREATE INDEX idx_skills_search ON skills(intent, category, level, name);

-- 4. Proof links attached to a skill (GitHub repo, certificate, portfolio, video, etc.)
CREATE TABLE skill_proof_links (
    id          BIGSERIAL PRIMARY KEY,
    skill_id    BIGINT       NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    title       VARCHAR(150) NOT NULL,
    url         VARCHAR(500) NOT NULL,
    proof_type  VARCHAR(20)  NOT NULL,
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_proof_type CHECK (proof_type IN ('GITHUB', 'PORTFOLIO', 'CERT', 'VIDEO', 'OTHER'))
);

CREATE INDEX idx_skill_proofs_skill_id ON skill_proof_links(skill_id);
