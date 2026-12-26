-- V7: Razorpay TEST mode credit purchase orders (Phase 7)

CREATE TABLE payment_orders (
    id                  BIGSERIAL    PRIMARY KEY,
    user_id             BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    pack_code           VARCHAR(30)  NOT NULL,
    credits_to_grant    INTEGER      NOT NULL,
    amount_paise        INTEGER      NOT NULL,
    currency            VARCHAR(10)  NOT NULL DEFAULT 'INR',
    razorpay_order_id   VARCHAR(100) NOT NULL UNIQUE,
    razorpay_payment_id VARCHAR(100) UNIQUE,
    razorpay_signature  VARCHAR(255),
    status              VARCHAR(20)  NOT NULL DEFAULT 'CREATED',
    verified_at         TIMESTAMP,
    created_at          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_payment_credits_pos CHECK (credits_to_grant > 0),
    CONSTRAINT chk_payment_amount_pos CHECK (amount_paise > 0),
    CONSTRAINT chk_payment_status CHECK (status IN ('CREATED', 'PAID', 'FAILED'))
);

CREATE INDEX idx_payment_orders_user ON payment_orders(user_id, created_at DESC);
