package com.sportbook.controller;

import com.sportbook.entity.*;
import com.sportbook.repository.*;
import com.sportbook.service.EmailService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/AdminRequests")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminRequestController {

    private final OwnerRegistrationRequestRepository requestRepository;
    private final UserRepository userRepository;
    private final FieldRepository fieldRepository;
    private final FieldOptionRepository fieldOptionRepository;
    private final FieldImageRepository fieldImageRepository;
    private final SubCourtRepository subCourtRepository;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;

    @GetMapping
    public ResponseEntity<?> getAdminRequests() {
        List<OwnerRegistrationRequest> requests = requestRepository.findAll().stream()
                .sorted(Comparator.comparing(OwnerRegistrationRequest::getCreatedAt).reversed())
                .collect(Collectors.toList());

        List<Map<String, Object>> result = new ArrayList<>();
        for (OwnerRegistrationRequest r : requests) {
            Map<String, Object> map = new HashMap<>();
            map.put("id", r.getId());
            map.put("ownerName", r.getUser() != null ? r.getUser().getFullName() : null);
            map.put("email", r.getUser() != null ? r.getUser().getEmail() : null);
            map.put("phone", r.getContactPhone());
            map.put("complexName", r.getFieldName());
            map.put("status", r.getStatus());
            map.put("createdAt", r.getCreatedAt());
            map.put("address", r.getAddress());
            map.put("businessLicenseUrl", r.getBusinessLicenseUrl());
            
            List<Map<String, Object>> options = new ArrayList<>();
            if (r.getRegistrationFieldOptions() != null) {
                for (RegistrationFieldOption o : r.getRegistrationFieldOptions()) {
                    Map<String, Object> optMap = new HashMap<>();
                    optMap.put("categoryName", o.getCategory() != null ? o.getCategory().getName() : null);
                    optMap.put("quantity", o.getQuantity());
                    optMap.put("price", o.getPrice());
                    optMap.put("operatingHours", o.getOperatingHours());
                    optMap.put("imageUrl", o.getImageUrl());
                    options.add(optMap);
                }
            }
            map.put("options", options);
            result.add(map);
        }

        return ResponseEntity.ok(result);
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<?> approveRequest(@PathVariable Integer id) {
        Optional<OwnerRegistrationRequest> optReq = requestRepository.findById(id);
        if (optReq.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("message", "Request not found"));
        }
        OwnerRegistrationRequest request = optReq.get();
        if (!"Pending".equals(request.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Request is not pending"));
        }

        User user = request.getUser();
        if (user == null) {
            return ResponseEntity.status(404).body(Map.of("message", "User not found"));
        }

        String newPassword = "Owner@" + (100000 + new Random().nextInt(900000));
        user.setPasswordHash(passwordEncoder.encode(newPassword));

        Set<Role> roles = new HashSet<>();
        roles.add(Role.OWNER);
        user.setRoles(roles);
        userRepository.save(user);

        String firstImage = null;
        if (request.getRegistrationFieldOptions() != null) {
            for (RegistrationFieldOption ro : request.getRegistrationFieldOptions()) {
                if (ro.getImageUrl() != null && !ro.getImageUrl().isEmpty()) {
                    firstImage = ro.getImageUrl().split(",")[0];
                    break;
                }
            }
        }

        Field field = Field.builder()
                .name(request.getFieldName())
                .description("Sân mới đăng ký")
                .address(request.getAddress())
                .contactPhone(request.getContactPhone())
                .owner(user)
                .imageUrl(firstImage)
                .build();
        fieldRepository.save(field);

        if (request.getRegistrationFieldOptions() != null) {
            for (RegistrationFieldOption regOpt : request.getRegistrationFieldOptions()) {
                FieldOption fieldOpt = FieldOption.builder()
                        .field(field)
                        .category(regOpt.getCategory())
                        .price(regOpt.getPrice())
                        .operatingHours(regOpt.getOperatingHours())
                        .build();
                fieldOptionRepository.save(fieldOpt);

                if (regOpt.getImageUrl() != null && !regOpt.getImageUrl().isEmpty()) {
                    String[] urls = regOpt.getImageUrl().split(",");
                    for (String url : urls) {
                        if (!url.trim().isEmpty()) {
                            FieldImage fieldImage = FieldImage.builder()
                                    .field(field)
                                    .url(url.trim())
                                    .build();
                            fieldImageRepository.save(fieldImage);
                        }
                    }
                }

                int quantity = regOpt.getQuantity() != null ? regOpt.getQuantity() : 1;
                for (int i = 1; i <= quantity; i++) {
                    SubCourt subCourt = SubCourt.builder()
                            .fieldOption(fieldOpt)
                            .name("Sân " + i)
                            .status("Active")
                            .build();
                    subCourtRepository.save(subCourt);
                }
            }
        }

        request.setStatus("Approved");
        requestRepository.save(request);

        String emailSubject = "Yêu cầu Đăng ký Đối tác được Phê duyệt";
        String emailBody = String.format("Chúc mừng! Yêu cầu đăng ký sân '%s' của bạn đã được duyệt.<br><br>Thông tin đăng nhập của bạn:<br>- Tài khoản: %s<br>- Mật khẩu: %s<br><br>Bạn có thể đăng nhập và bắt đầu quản lý sân ngay bây giờ.",
                request.getFieldName(), user.getEmail(), newPassword);
        emailService.sendEmail(user.getEmail(), emailSubject, emailBody);

        return ResponseEntity.ok(Map.of("Status", "Success", "Message", "Request approved and courts generated."));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<?> rejectRequest(@PathVariable Integer id) {
        Optional<OwnerRegistrationRequest> optReq = requestRepository.findById(id);
        if (optReq.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("message", "Request not found"));
        }
        OwnerRegistrationRequest request = optReq.get();
        if (!"Pending".equals(request.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Request is not pending"));
        }

        request.setStatus("Rejected");
        requestRepository.save(request);

        if (request.getUser() != null) {
            String emailSubject = "Yêu cầu Đăng ký Đối tác bị Từ chối";
            String emailBody = String.format("Rất tiếc, yêu cầu đăng ký sân '%s' của bạn không được phê duyệt. Vui lòng liên hệ Admin để biết thêm chi tiết.", request.getFieldName());
            emailService.sendEmail(request.getUser().getEmail(), emailSubject, emailBody);
        }

        return ResponseEntity.ok(Map.of("Status", "Success", "Message", "Request rejected."));
    }
}
