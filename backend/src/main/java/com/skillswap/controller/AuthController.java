package com.skillswap.controller;

import com.skillswap.dto.AuthDTO;
import com.skillswap.dto.UserDTO;
import com.skillswap.entity.User;
import com.skillswap.security.JwtService;
import com.skillswap.security.UserPrincipal;
import com.skillswap.service.EmailVerificationService;
import com.skillswap.service.PasswordResetService;
import com.skillswap.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;
    private final EmailVerificationService emailVerificationService;
    private final PasswordResetService passwordResetService;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    @PostMapping("/register")
    public ResponseEntity<AuthDTO.AuthResponse> register(
            @Valid @RequestBody UserDTO.RegisterRequest request) {

        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .password(request.getPassword())
                .displayName(request.getDisplayName())
                .bio(request.getBio())
                .build();

        User saved = userService.registerUser(user);
        String token = jwtService.generateToken(saved);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(AuthDTO.AuthResponse.builder()
                        .token(token)
                        .expiresInMs(jwtService.getExpirationMs())
                        .user(UserDTO.Response.fromEntity(saved))
                        .build());
    }

    @PostMapping("/login")
    public ResponseEntity<AuthDTO.AuthResponse> login(
            @Valid @RequestBody AuthDTO.LoginRequest request) {

        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getUsername(),
                        request.getPassword()
                )
        );

        User user = (auth.getPrincipal() instanceof UserPrincipal principal)
                ? principal.getUser()
                : userService.getUserByUsername(request.getUsername());
        String token = jwtService.generateToken(user);

        return ResponseEntity.ok(AuthDTO.AuthResponse.builder()
                .token(token)
                .expiresInMs(jwtService.getExpirationMs())
                .user(UserDTO.Response.fromEntity(user))
                .build());
    }

    @GetMapping("/verify-email")
    public ResponseEntity<Map<String, Object>> verifyEmailGet(@RequestParam String token) {
        User user = emailVerificationService.verifyToken(token);
        return ResponseEntity.ok(Map.of(
                "message", "Email verified successfully",
                "emailVerified", true,
                "username", user.getUsername()
        ));
    }

    @PostMapping("/verify-email")
    public ResponseEntity<Map<String, Object>> verifyEmailPost(@RequestBody Map<String, String> body) {
        User user = emailVerificationService.verifyToken(body.get("token"));
        return ResponseEntity.ok(Map.of(
                "message", "Email verified successfully",
                "emailVerified", true,
                "username", user.getUsername()
        ));
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<Map<String, String>> resendVerification(
            @AuthenticationPrincipal UserDetails userDetails) {
        emailVerificationService.resendVerification(userDetails.getUsername());
        return ResponseEntity.ok(Map.of(
                "message", "Verification email sent. Check your inbox."
        ));
    }

    /**
     * Always returns the same generic response so attackers cannot tell which emails exist.
     */
    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(@RequestBody Map<String, String> body) {
        passwordResetService.requestReset(body.get("email"));
        return ResponseEntity.ok(Map.of(
                "message", "If an account exists for that email, we sent a password reset link."
        ));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(@RequestBody Map<String, String> body) {
        passwordResetService.resetPassword(body.get("token"), body.get("password"));
        return ResponseEntity.ok(Map.of(
                "message", "Your password has been updated. You can sign in now."
        ));
    }

    @GetMapping("/me")
    public ResponseEntity<UserDTO.Response> me(
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = (userDetails instanceof UserPrincipal principal)
                ? principal.getUser()
                : userService.getUserByUsername(userDetails.getUsername());
        return ResponseEntity.ok(UserDTO.Response.fromEntity(user));
    }
}
