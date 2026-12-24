package com.sportbook.service;

import com.sportbook.dto.request.*;
import com.sportbook.dto.response.*;
import com.sportbook.entity.Role;
import com.sportbook.entity.User;
import com.sportbook.repository.UserRepository;
import com.sportbook.security.CustomUserDetails;
import com.sportbook.security.JwtTokenProvider;
import dev.samstevens.totp.code.CodeVerifier;
import dev.samstevens.totp.code.DefaultCodeGenerator;
import dev.samstevens.totp.code.DefaultCodeVerifier;
import dev.samstevens.totp.code.HashingAlgorithm;
import dev.samstevens.totp.exceptions.QrGenerationException;
import dev.samstevens.totp.qr.QrData;
import dev.samstevens.totp.qr.QrGenerator;
import dev.samstevens.totp.qr.ZxingPngQrGenerator;
import dev.samstevens.totp.secret.DefaultSecretGenerator;
import dev.samstevens.totp.secret.SecretGenerator;
import dev.samstevens.totp.time.SystemTimeProvider;
import dev.samstevens.totp.time.TimeProvider;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import static dev.samstevens.totp.util.Utils.getDataUriForImage;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final EmailService emailService;

    private final Map<String, String> resetTokens = new ConcurrentHashMap<>();

    public ApiResponse<Void> register(RegisterRequest request) {
        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            return new ApiResponse<>(false, "Email is already registered", null);
        }

        User user = User.builder()
                .id(UUID.randomUUID().toString())
                .email(request.getEmail())
                .fullName(request.getFullName())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .roles(Set.of(Role.USER))
                .twoFactorEnabled(false)
                .dateOfBirth(request.getDateOfBirth())
                .phoneNumber(request.getPhoneNumber())
                .address(request.getAddress())
                .build();
        userRepository.save(user);

        return new ApiResponse<>(true, "Registration successful", null);
    }

    public Object login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Invalid credentials"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new RuntimeException("Invalid credentials");
        }

        if (user.isTwoFactorEnabled()) {
            return new TwoFAResponse(true, user.getEmail());
        }

        CustomUserDetails userDetails = CustomUserDetails.build(user);
        String token = jwtTokenProvider.generateToken(userDetails);
        String refreshToken = jwtTokenProvider.generateRefreshToken();
        
        user.setRefreshToken(refreshToken);
        user.setRefreshTokenExpiryTime(LocalDateTime.now().plusDays(7));
        userRepository.save(user);

        return new AuthResponse(token, LocalDateTime.now().plusDays(1), refreshToken);
    }

    public AuthResponse login2FA(Login2FARequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!verifyCode(user.getTwoFactorSecret(), request.getCode())) {
            throw new RuntimeException("Invalid 2FA code");
        }

        CustomUserDetails userDetails = CustomUserDetails.build(user);
        String token = jwtTokenProvider.generateToken(userDetails);
        String refreshToken = jwtTokenProvider.generateRefreshToken();

        user.setRefreshToken(refreshToken);
        user.setRefreshTokenExpiryTime(LocalDateTime.now().plusDays(7));
        userRepository.save(user);

        return new AuthResponse(token, LocalDateTime.now().plusDays(1), refreshToken);
    }

    public TwoFASetupResponse enable2FA(String userId) {
        User user = userRepository.findById(userId).orElseThrow();
        
        SecretGenerator secretGenerator = new DefaultSecretGenerator();
        String secret = secretGenerator.generate();
        
        user.setTwoFactorSecret(secret);
        userRepository.save(user);
        
        QrData data = new QrData.Builder()
                .label(user.getEmail())
                .secret(secret)
                .issuer("SportBook")
                .algorithm(HashingAlgorithm.SHA1)
                .digits(6)
                .period(30)
                .build();

        QrGenerator generator = new ZxingPngQrGenerator();
        try {
            byte[] imageData = generator.generate(data);
            String mimeType = generator.getImageMimeType();
            String qrCodeUri = getDataUriForImage(imageData, mimeType);
            
            return new TwoFASetupResponse(qrCodeUri, secret);
        } catch (QrGenerationException e) {
            throw new RuntimeException("Could not generate QR code", e);
        }
    }

    public ApiResponse<Void> verify2FASetup(String userId, String code) {
        User user = userRepository.findById(userId).orElseThrow();
        
        if (verifyCode(user.getTwoFactorSecret(), code)) {
            user.setTwoFactorEnabled(true);
            userRepository.save(user);
            return new ApiResponse<>(true, "2FA enabled successfully", null);
        }
        return new ApiResponse<>(false, "Invalid verification code", null);
    }

    public void forgotPassword(String email) {
        User user = userRepository.findByEmail(email).orElse(null);
        if (user != null) {
            String token = UUID.randomUUID().toString();
            resetTokens.put(token, user.getEmail());
            
            String resetLink = "http://localhost:3000/reset-password?token=" + token;
            String htmlBody = "<p>Click the link below to reset your password:</p><a href=\"" + resetLink + "\">Reset Password</a>";
            emailService.sendEmail(email, "Password Reset", htmlBody);
        }
    }

    public ApiResponse<Void> resetPassword(ResetPasswordRequest request) {
        String email = resetTokens.get(request.getToken());
        if (email == null) {
            throw new RuntimeException("Invalid token");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
                
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        resetTokens.remove(request.getToken());
        userRepository.save(user);
        
        return new ApiResponse<>(true, "Password reset successful", null);
    }

    @org.springframework.beans.factory.annotation.Value("${app.google.client-id}")
    private String googleClientId;

    public AuthResponse googleLogin(GoogleLoginRequest request) {
        try {
            com.google.api.client.http.HttpTransport transport = new com.google.api.client.http.javanet.NetHttpTransport();
            com.google.api.client.json.JsonFactory jsonFactory = new com.google.api.client.json.gson.GsonFactory();

            com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier verifier = new com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier.Builder(transport, jsonFactory)
                    .setAudience(java.util.Collections.singletonList(googleClientId))
                    .build();

            com.google.api.client.googleapis.auth.oauth2.GoogleIdToken idToken = verifier.verify(request.getTokenId());
            if (idToken != null) {
                com.google.api.client.googleapis.auth.oauth2.GoogleIdToken.Payload payload = idToken.getPayload();
                String email = payload.getEmail();
                String name = (String) payload.get("name");
                String picture = (String) payload.get("picture");

                User user = userRepository.findByEmail(email).orElseGet(() -> {
                    User newUser = User.builder()
                        .id(UUID.randomUUID().toString())
                        .email(email)
                        .fullName(name)
                        .roles(Set.of(Role.USER))
                        .twoFactorEnabled(false)
                        .avatar(picture)
                        .build();
                    return userRepository.save(newUser);
                });

                CustomUserDetails userDetails = CustomUserDetails.build(user);
                String token = jwtTokenProvider.generateToken(userDetails);
                String refreshToken = jwtTokenProvider.generateRefreshToken();

                user.setRefreshToken(refreshToken);
                user.setRefreshTokenExpiryTime(LocalDateTime.now().plusDays(7));
                userRepository.save(user);

                return new AuthResponse(token, LocalDateTime.now().plusDays(1), refreshToken);
            } else {
                throw new RuntimeException("Invalid ID token.");
            }
        } catch (Exception e) {
            throw new RuntimeException("Google login failed: " + e.getMessage(), e);
        }
    }

    public AuthResponse refreshToken(TokenRefreshRequest request) {
        Claims claims = jwtTokenProvider.getClaimsFromExpiredToken(request.getAccessToken());
        if (claims == null) {
            throw new RuntimeException("Invalid access token");
        }
        
        String userId = claims.get("userId", String.class);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
                
        if (user.getRefreshToken() == null || !user.getRefreshToken().equals(request.getRefreshToken())) {
            throw new RuntimeException("Invalid refresh token");
        }
        
        if (user.getRefreshTokenExpiryTime() == null || user.getRefreshTokenExpiryTime().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Refresh token expired");
        }
        
        CustomUserDetails userDetails = CustomUserDetails.build(user);
        String newToken = jwtTokenProvider.generateToken(userDetails);
        String newRefreshToken = jwtTokenProvider.generateRefreshToken();
        
        user.setRefreshToken(newRefreshToken);
        user.setRefreshTokenExpiryTime(LocalDateTime.now().plusDays(7));
        userRepository.save(user);
        
        return new AuthResponse(newToken, LocalDateTime.now().plusDays(1), newRefreshToken);
    }

    private boolean verifyCode(String secret, String code) {
        if (secret == null || code == null) return false;
        TimeProvider timeProvider = new SystemTimeProvider();
        CodeVerifier verifier = new DefaultCodeVerifier(new DefaultCodeGenerator(), timeProvider);
        return verifier.isValidCode(secret, code);
    }
}
