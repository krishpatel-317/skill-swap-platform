package com.skillswap.dto;

import com.skillswap.entity.PaymentOrder;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

public class PaymentDTO {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreditPack {
        private String packCode;
        private String name;
        private int credits;
        private int amountPaise;
        private String currency;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateOrderRequest {
        @NotBlank(message = "packCode is required")
        private String packCode;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class VerifyPaymentRequest {
        @NotBlank(message = "razorpayOrderId is required")
        private String razorpayOrderId;

        @NotBlank(message = "razorpayPaymentId is required")
        private String razorpayPaymentId;

        @NotBlank(message = "razorpaySignature is required")
        private String razorpaySignature;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class OrderResponse {
        private Long id;
        private String packCode;
        private int creditsToGrant;
        private int amountPaise;
        private String currency;
        private String razorpayOrderId;
        private String razorpayKeyId;
        private boolean mockMode;
        private PaymentOrder.PaymentStatus status;
        private String razorpayPaymentId;
        private LocalDateTime verifiedAt;
        private LocalDateTime createdAt;

        public static OrderResponse fromEntity(PaymentOrder o, String keyId, boolean mockMode) {
            return OrderResponse.builder()
                    .id(o.getId())
                    .packCode(o.getPackCode())
                    .creditsToGrant(o.getCreditsToGrant())
                    .amountPaise(o.getAmountPaise())
                    .currency(o.getCurrency())
                    .razorpayOrderId(o.getRazorpayOrderId())
                    .razorpayKeyId(keyId)
                    .mockMode(mockMode)
                    .status(o.getStatus())
                    .razorpayPaymentId(o.getRazorpayPaymentId())
                    .verifiedAt(o.getVerifiedAt())
                    .createdAt(o.getCreatedAt())
                    .build();
        }
    }
}
