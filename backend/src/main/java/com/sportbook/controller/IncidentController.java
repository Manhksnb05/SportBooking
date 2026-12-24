package com.sportbook.controller;

import com.sportbook.entity.*;
import com.sportbook.repository.*;
import com.sportbook.service.EmailService;
import com.sportbook.service.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/Incidents")
@RequiredArgsConstructor
public class IncidentController {

    private final IncidentRepository incidentRepository;
    private final IncidentMessageRepository incidentMessageRepository;
    private final IncidentImageRepository incidentImageRepository;
    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;
    private final EmailService emailService;

    @PostMapping
    public ResponseEntity<?> createIncident(
            @RequestParam(value = "title", required = false) String titleLower,
            @RequestParam(value = "Title", required = false) String titleUpper,
            @RequestParam(value = "description", required = false) String descLower,
            @RequestParam(value = "Description", required = false) String descUpper,
            @RequestParam(value = "images", required = false) List<MultipartFile> imagesLower,
            @RequestParam(value = "Images", required = false) List<MultipartFile> imagesUpper,
            Principal principal) {

        if (principal == null) {
            return ResponseEntity.status(401).build();
        }

        String title = (titleLower != null && !titleLower.trim().isEmpty()) ? titleLower : titleUpper;
        String description = (descLower != null) ? descLower : (descUpper != null ? descUpper : "");
        List<MultipartFile> images = (imagesLower != null && !imagesLower.isEmpty()) ? imagesLower : imagesUpper;

        if (title == null || title.trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Tiêu đề không được để trống.");
        }

        User user = userRepository.findByUsername(principal.getName())
                .orElseGet(() -> userRepository.findByEmail(principal.getName()).orElse(null));

        if (user == null) {
            return ResponseEntity.status(401).build();
        }

        Incident incident = Incident.builder()
                .user(user)
                .title(title)
                .description(description)
                .status("Pending")
                .createdAt(LocalDateTime.now())
                .build();
        
        incidentRepository.save(incident);

        if (images != null && !images.isEmpty()) {
            for (MultipartFile file : images) {
                if (file.getSize() > 5 * 1024 * 1024) {
                    return ResponseEntity.badRequest().body("Ảnh không được vượt quá 5MB.");
                }
                
                String fileUrl = fileStorageService.storeFile(file, "incidents");
                IncidentImage incidentImage = IncidentImage.builder()
                        .incident(incident)
                        .imageUrl(fileUrl)
                        .build();
                incidentImageRepository.save(incidentImage);
            }
        }

        List<User> admins = userRepository.findAll().stream()
                .filter(u -> u.getRoles() != null && u.getRoles().contains(Role.ADMIN))
                .collect(Collectors.toList());

        for (User admin : admins) {
            Notification notification = Notification.builder()
                    .user(admin)
                    .title("Sự cố mới")
                    .message("Có một sự cố mới được tạo: " + incident.getTitle())
                    .type("Incident")
                    .relatedId(String.valueOf(incident.getId()))
                    .createdAt(LocalDateTime.now())
                    .isRead(false)
                    .build();
            notificationRepository.save(notification);
        }

        return ResponseEntity.ok(Map.of(
                "Status", "Success",
                "Message", "Đã gửi báo cáo sự cố thành công.",
                "IncidentId", incident.getId()
        ));
    }

    @GetMapping("/my-incidents")
    public ResponseEntity<?> getMyIncidents(Principal principal) {
        if (principal == null) return ResponseEntity.status(401).build();

        User user = userRepository.findByUsername(principal.getName())
                .orElseGet(() -> userRepository.findByEmail(principal.getName()).orElse(null));
        
        if (user == null) return ResponseEntity.status(401).build();

        List<Incident> incidents = incidentRepository.findByUserId(user.getId());
        incidents.sort(Comparator.comparing(Incident::getCreatedAt).reversed());

        return ResponseEntity.ok(incidents);
    }

    @GetMapping("/all")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getAllIncidents() {
        List<Incident> incidents = incidentRepository.findAll();
        incidents.sort(Comparator.comparing(Incident::getCreatedAt).reversed());
        return ResponseEntity.ok(incidents);
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateStatus(@PathVariable Integer id, @RequestBody Map<String, String> request) {
        Optional<Incident> opt = incidentRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();
        
        Incident incident = opt.get();
        String status = request.get("status");
        
        List<String> validStatuses = Arrays.asList("Pending", "Processing", "Resolved");
        if (!validStatuses.contains(status)) {
            return ResponseEntity.badRequest().body("Trạng thái không hợp lệ.");
        }

        incident.setStatus(status);
        incidentRepository.save(incident);

        Notification notification = Notification.builder()
                .user(incident.getUser())
                .title("Cập nhật sự cố")
                .message("Sự cố của bạn (" + incident.getTitle() + ") đã được chuyển sang trạng thái: " + incident.getStatus())
                .type("Incident")
                .relatedId(String.valueOf(incident.getId()))
                .createdAt(LocalDateTime.now())
                .isRead(false)
                .build();
        notificationRepository.save(notification);

        return ResponseEntity.ok(Map.of("Status", "Success", "Message", "Cập nhật trạng thái sự cố thành công."));
    }

    @GetMapping("/{id}/messages")
    public ResponseEntity<?> getIncidentMessages(@PathVariable Integer id, Principal principal) {
        if (principal == null) return ResponseEntity.status(401).build();
        User user = userRepository.findByUsername(principal.getName())
                .orElseGet(() -> userRepository.findByEmail(principal.getName()).orElse(null));
        if (user == null) return ResponseEntity.status(401).build();

        Optional<Incident> opt = incidentRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.status(404).body("Sự cố không tồn tại.");
        
        Incident incident = opt.get();
        boolean isAdmin = user.getRoles() != null && user.getRoles().contains(Role.ADMIN);
        
        if (!isAdmin && !incident.getUser().getId().equals(user.getId())) {
            return ResponseEntity.status(403).build();
        }

        List<IncidentMessage> messages = incidentMessageRepository.findByIncidentIdOrderByCreatedAtAsc(id);
        List<Map<String, Object>> result = new ArrayList<>();
        for (IncidentMessage m : messages) {
            Map<String, Object> map = new HashMap<>();
            map.put("id", m.getId());
            map.put("message", m.getMessage());
            map.put("createdAt", m.getCreatedAt());
            map.put("senderId", m.getSender() != null ? m.getSender().getId() : null);
            map.put("senderName", m.getSender() != null ? m.getSender().getFullName() : null);
            map.put("isAdmin", m.getSender() != null && m.getSender().getRoles().contains(Role.ADMIN));
            result.add(map);
        }

        return ResponseEntity.ok(result);
    }

    @PostMapping("/{id}/messages")
    public ResponseEntity<?> sendIncidentMessage(
            @PathVariable Integer id,
            @RequestBody Map<String, String> request,
            Principal principal) {
        if (principal == null) return ResponseEntity.status(401).build();
        User user = userRepository.findByUsername(principal.getName())
                .orElseGet(() -> userRepository.findByEmail(principal.getName()).orElse(null));
        if (user == null) return ResponseEntity.status(401).build();

        String message = request.get("message");
        if (message == null || message.trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Tin nhắn không được để trống.");
        }

        Optional<Incident> opt = incidentRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.status(404).body("Sự cố không tồn tại.");
        
        Incident incident = opt.get();
        boolean isAdmin = user.getRoles() != null && user.getRoles().contains(Role.ADMIN);

        if (!isAdmin && !incident.getUser().getId().equals(user.getId())) {
            return ResponseEntity.status(403).build();
        }

        IncidentMessage incidentMessage = IncidentMessage.builder()
                .incident(incident)
                .sender(user)
                .message(message)
                .createdAt(LocalDateTime.now())
                .build();
        incidentMessageRepository.save(incidentMessage);

        if (isAdmin) {
            Notification notification = Notification.builder()
                    .user(incident.getUser())
                    .title("Phản hồi mới từ Admin")
                    .message("Admin vừa trả lời trong sự cố '" + incident.getTitle() + "' của bạn.")
                    .type("Incident")
                    .relatedId(String.valueOf(incident.getId()))
                    .createdAt(LocalDateTime.now())
                    .isRead(false)
                    .build();
            notificationRepository.save(notification);

            if (incident.getUser().getEmail() != null) {
                String emailSubject = "SportBook - Phản hồi sự cố";
                String emailHtml = "<h3>Chào " + incident.getUser().getFullName() + ",</h3>" +
                        "<p>Quản trị viên vừa trả lời yêu cầu hỗ trợ sự cố của bạn: <b>" + incident.getTitle() + "</b></p>" +
                        "<p>Nội dung: <i>" + message + "</i></p>" +
                        "<p>Vui lòng đăng nhập vào hệ thống để xem chi tiết.</p>";
                emailService.sendEmail(incident.getUser().getEmail(), emailSubject, emailHtml);
            }
        } else {
            List<User> admins = userRepository.findAll().stream()
                    .filter(u -> u.getRoles() != null && u.getRoles().contains(Role.ADMIN))
                    .collect(Collectors.toList());

            for (User admin : admins) {
                Notification notification = Notification.builder()
                        .user(admin)
                        .title("Khách hàng phản hồi")
                        .message("Khách hàng " + (incident.getUser() != null ? incident.getUser().getFullName() : "") + " vừa trả lời trong sự cố '" + incident.getTitle() + "'.")
                        .type("Incident")
                        .relatedId(String.valueOf(incident.getId()))
                        .createdAt(LocalDateTime.now())
                        .isRead(false)
                        .build();
                notificationRepository.save(notification);
            }
        }

        return ResponseEntity.ok(Map.of("Status", "Success", "Message", "Gửi tin nhắn thành công."));
    }
}
