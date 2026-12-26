package com.skillswap.controller;

import com.skillswap.dto.CircleDTO;
import com.skillswap.entity.Circle;
import com.skillswap.service.CircleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/circles")
@RequiredArgsConstructor
public class CircleController {

    private final CircleService circleService;

    @PostMapping
    public ResponseEntity<CircleDTO.Response> proposeCircle(
            @Valid @RequestBody CircleDTO.CreateRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        Circle circle = circleService.proposeCircle(userDetails.getUsername(), request.getLegs());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(CircleDTO.Response.fromEntity(circle));
    }

    @GetMapping("/my")
    public ResponseEntity<List<CircleDTO.Response>> getMyCircles(
            @AuthenticationPrincipal UserDetails userDetails) {
        List<CircleDTO.Response> list = circleService.getMyCircles(userDetails.getUsername())
                .stream()
                .map(CircleDTO.Response::fromEntity)
                .toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<CircleDTO.Response> getCircle(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(CircleDTO.Response.fromEntity(
                circleService.getCircleById(id, userDetails.getUsername())));
    }

    @PutMapping("/{id}/accept")
    public ResponseEntity<CircleDTO.Response> acceptCircle(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(CircleDTO.Response.fromEntity(
                circleService.acceptCircle(id, userDetails.getUsername())));
    }

    @PutMapping("/{id}/decline")
    public ResponseEntity<CircleDTO.Response> declineCircle(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(CircleDTO.Response.fromEntity(
                circleService.declineCircle(id, userDetails.getUsername())));
    }
}
