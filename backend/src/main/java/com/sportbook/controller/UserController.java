package com.sportbook.controller;

import com.sportbook.dto.request.UpdateProfileRequest;
import com.sportbook.dto.response.UserListResponse;
import com.sportbook.dto.response.UserProfileResponse;
import com.sportbook.entity.Role;
import com.sportbook.entity.SubCourt;
import com.sportbook.entity.User;
import com.sportbook.repository.SubCourtRepository;
import com.sportbook.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/Users")
public class UserController {

    private final UserRepository userRepository;
    private final SubCourtRepository subCourtRepository;
    private final PasswordEncoder passwordEncoder;

    public UserController(UserRepository userRepository, SubCourtRepository subCourtRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.subCourtRepository = subCourtRepository;
        this.passwordEncoder = passwordEncoder;
    }

    private String getCurrentUserId() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return null;
        if (auth.getPrincipal() instanceof com.sportbook.security.CustomUserDetails cud) {
            return cud.getId();
        }
        return auth.getName();
    }

    @GetMapping("/profile")
    public ResponseEntity<?> getProfile() {
        String userId = getCurrentUserId();
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(404).build();
        }

        User user = userOpt.get();
        UserProfileResponse response = UserProfileResponse.builder()
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .dateOfBirth(user.getDateOfBirth())
                .phoneNumber(user.getPhoneNumber())
                .address(user.getAddress())
                .avatar(user.getAvatar())
                .build();

        return ResponseEntity.ok(response);
    }

    @PutMapping(value = "/profile", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> updateProfileMultipart(@ModelAttribute UpdateProfileRequest request) {
        String userId = getCurrentUserId();
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(404).build();
        }

        User user = userOpt.get();

        if (request.getFullName() != null) user.setFullName(request.getFullName());
        if (request.getDateOfBirth() != null) user.setDateOfBirth(request.getDateOfBirth());
        if (request.getPhoneNumber() != null) user.setPhoneNumber(request.getPhoneNumber());
        if (request.getAddress() != null) user.setAddress(request.getAddress());

        if (request.getAvatar() != null && !request.getAvatar().isEmpty()) {
            user.setAvatar("uploaded_avatar_" + request.getAvatar().getOriginalFilename());
        }

        userRepository.save(user);

        return ResponseEntity.ok(Map.of("status", "Success", "message", "Profile updated successfully."));
    }

    @PutMapping(value = "/profile", consumes = org.springframework.http.MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> updateProfileJson(@RequestBody Map<String, Object> body) {
        String userId = getCurrentUserId();
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(404).build();
        }

        User user = userOpt.get();

        if (body.containsKey("fullName") && body.get("fullName") != null) {
            user.setFullName(body.get("fullName").toString());
        }
        if (body.containsKey("phoneNumber") && body.get("phoneNumber") != null) {
            user.setPhoneNumber(body.get("phoneNumber").toString());
        }
        if (body.containsKey("address") && body.get("address") != null) {
            user.setAddress(body.get("address").toString());
        }
        if (body.containsKey("dateOfBirth") && body.get("dateOfBirth") != null) {
            String dobStr = body.get("dateOfBirth").toString().trim();
            if (!dobStr.isEmpty()) {
                user.setDateOfBirth(java.time.LocalDate.parse(dobStr.substring(0, 10)));
            }
        }
        if (body.containsKey("avatar") && body.get("avatar") != null) {
            user.setAvatar(body.get("avatar").toString());
        }

        userRepository.save(user);

        return ResponseEntity.ok(Map.of("status", "Success", "message", "Profile updated successfully."));
    }

    @GetMapping
    public ResponseEntity<?> getUsers() {
        List<User> users = userRepository.findAll();
        List<UserListResponse> userList = new ArrayList<>();

        for (User u : users) {
            boolean isLocked = u.getLockoutEnd() != null && u.getLockoutEnd().isAfter(LocalDateTime.now());
            List<String> roles = u.getRoles().stream().map(Enum::name).collect(Collectors.toList());
            
            UserListResponse res = UserListResponse.builder()
                    .id(u.getId())
                    .userName(u.getUsername())
                    .email(u.getEmail())
                    .fullName(u.getFullName())
                    .phoneNumber(u.getPhoneNumber())
                    .roles(roles)
                    .isLocked(isLocked)
                    .build();
            userList.add(res);
        }

        return ResponseEntity.ok(userList);
    }

    @PostMapping("/{id}/lock")
    public ResponseEntity<?> toggleLockUser(@PathVariable String id) {
        Optional<User> userOpt = userRepository.findById(id);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(404).build();
        }

        User user = userOpt.get();
        List<SubCourt> subCourts = subCourtRepository.findByFieldOptionFieldOwnerId(id);

        if (user.getLockoutEnd() != null && user.getLockoutEnd().isAfter(LocalDateTime.now())) {
            // MỞ KHÓA
            user.setLockoutEnd(null);
            for (SubCourt sc : subCourts) {
                sc.setStatus("Active"); // Bật lại sân
            }
        } else {
            // KHÓA 100 NĂM
            user.setLockoutEnd(LocalDateTime.now().plusYears(100));
            for (SubCourt sc : subCourts) {
                sc.setStatus("Inactive"); // Khóa sân
            }
        }

        userRepository.save(user);
        subCourtRepository.saveAll(subCourts);

        return ResponseEntity.ok().build();
    }
}
