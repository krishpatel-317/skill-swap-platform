package com.skillswap.controller;

import com.skillswap.dto.PaymentDTO;
import com.skillswap.entity.PaymentOrder;
import com.skillswap.service.PaymentService;
import com.skillswap.service.RazorpayService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;
    private final RazorpayService razorpayService;

    @GetMapping("/packs")
    public ResponseEntity<List<PaymentDTO.CreditPack>> listPacks() {
        return ResponseEntity.ok(paymentService.listPacks());
    }

    @PostMapping("/orders")
    public ResponseEntity<PaymentDTO.OrderResponse> createOrder(
            @Valid @RequestBody PaymentDTO.CreateOrderRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        PaymentOrder order = paymentService.createOrder(userDetails.getUsername(), request.getPackCode());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(PaymentDTO.OrderResponse.fromEntity(
                        order, razorpayService.getPublicKeyId(), razorpayService.isMockMode()));
    }

    @PostMapping("/verify")
    public ResponseEntity<PaymentDTO.OrderResponse> verifyPayment(
            @Valid @RequestBody PaymentDTO.VerifyPaymentRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        PaymentOrder order = paymentService.verifyAndCredit(
                userDetails.getUsername(),
                request.getRazorpayOrderId(),
                request.getRazorpayPaymentId(),
                request.getRazorpaySignature()
        );
        return ResponseEntity.ok(PaymentDTO.OrderResponse.fromEntity(
                order, razorpayService.getPublicKeyId(), razorpayService.isMockMode()));
    }

    @GetMapping("/my")
    public ResponseEntity<List<PaymentDTO.OrderResponse>> getMyOrders(
            @AuthenticationPrincipal UserDetails userDetails) {
        List<PaymentDTO.OrderResponse> list = paymentService.getMyOrders(userDetails.getUsername())
                .stream()
                .map(o -> PaymentDTO.OrderResponse.fromEntity(
                        o, razorpayService.getPublicKeyId(), razorpayService.isMockMode()))
                .toList();
        return ResponseEntity.ok(list);
    }
}
