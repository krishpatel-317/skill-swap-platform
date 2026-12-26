-- V6: Link reviews to COMPLETED sessions (keeping legacy swap_request_id reviews working) (Phase 6)

ALTER TABLE reviews ALTER COLUMN swap_request_id DROP NOT NULL;
ALTER TABLE reviews ADD COLUMN session_id BIGINT REFERENCES sessions(id) ON DELETE CASCADE;

ALTER TABLE reviews ADD CONSTRAINT uq_reviews_session_reviewer UNIQUE (session_id, reviewer_id);
ALTER TABLE reviews ADD CONSTRAINT chk_reviews_target CHECK (
    (swap_request_id IS NOT NULL AND session_id IS NULL)
    OR (swap_request_id IS NULL AND session_id IS NOT NULL)
);

CREATE INDEX idx_reviews_session_id ON reviews(session_id);
