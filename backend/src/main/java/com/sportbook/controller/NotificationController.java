package com.sportbook.controller;

import com.sportbook.entity.Notification;
import com.sportbook.repository.NotificationRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/Notifications")
public class NotificationController {

    private final NotificationRepository notificationRepository;

    public NotificationController(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    private String getUserId() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return null;
        if (auth.getPrincipal() instanceof com.sportbook.security.CustomUserDetails cud) {
            return cud.getId();
        }
        return auth.getName();
    }

    @GetMapping
    public ResponseEntity<?> getNotifications() {
        String userId = getUserId();
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }

        List<Notification> notifications = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .limit(50)
                .collect(Collectors.toList());

        return ResponseEntity.ok(notifications);
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<?> markAsRead(@PathVariable Integer id) {
        String userId = getUserId();
        if (userId == null) {
            return ResponseEntity.status(401).build();
        }

        Notification notification = notificationRepository.findById(id).orElse(null);

        if (notification == null) {
            return ResponseEntity.status(404).body("Notification not found.");
        }

        if (!notification.getUser().getId().equals(userId)) {
            return ResponseEntity.status(403).build();
        }

        notification.setRead(true);
        notificationRepository.save(notification);

        return ResponseEntity.ok(Map.of("status", "Success", "message", "Notification marked as read."));
    }
}
