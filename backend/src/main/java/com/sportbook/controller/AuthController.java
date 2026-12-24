package com.sportbook.controller;

import com.sportbook.dto.request.*;
import com.sportbook.dto.response.*;
import com.sportbook.service.AuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.Authentication;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/Auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    private String getUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return null;
        if (auth.getPrincipal() instanceof com.sportbook.security.CustomUserDetails cud) {
            return cud.getId();
        }
        return auth.getName();
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody @Valid RegisterRequest model) {
        return ResponseEntity.ok(authService.register(model));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody @Valid LoginRequest model) {
        return ResponseEntity.ok(authService.login(model));
    }

    @PostMapping("/login-2fa")
    public ResponseEntity<?> login2FA(@RequestBody @Valid Login2FARequest model) {
        return ResponseEntity.ok(authService.login2FA(model));
    }

    @PostMapping("/enable-2fa")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> enable2FA() {
        return ResponseEntity.ok(authService.enable2FA(getUserId()));
    }

    @PostMapping("/verify-2fa-setup")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> verify2FASetup(@RequestBody @Valid Verify2FARequest model) {
        return ResponseEntity.ok(authService.verify2FASetup(getUserId(), model.getCode()));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody @Valid ForgotPasswordRequest model) {
        authService.forgotPassword(model.getEmail());
        return ResponseEntity.ok().build();
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody @Valid ResetPasswordRequest model) {
        return ResponseEntity.ok(authService.resetPassword(model));
    }

    @PostMapping("/google-login")
    public ResponseEntity<?> googleLogin(@RequestBody @Valid GoogleLoginRequest model) {
        return ResponseEntity.ok(authService.googleLogin(model));
    }

    @PostMapping("/refresh-token")
    public ResponseEntity<?> refreshToken(@RequestBody @Valid TokenRefreshRequest model) {
        return ResponseEntity.ok(authService.refreshToken(model));
    }
}
