package com.sportbook.controller;

import com.sportbook.entity.*;
import com.sportbook.repository.*;
import com.sportbook.dto.request.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.Authentication;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.util.*;
import java.time.*;
import java.math.BigDecimal;

@RestController
@RequestMapping("/api/Bookings")
public class BookingController {
    private final BookingRepository bookingRepository;
    private final SubCourtRepository subCourtRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public BookingController(BookingRepository bookingRepository, SubCourtRepository subCourtRepository, UserRepository userRepository, SimpMessagingTemplate messagingTemplate) {
        this.bookingRepository = bookingRepository;
        this.subCourtRepository = subCourtRepository;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    private String getUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return null;
        if (auth.getPrincipal() instanceof com.sportbook.security.CustomUserDetails cud) {
            return cud.getId();
        }
        return auth.getName();
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getAllBookings() {
        return ResponseEntity.ok(bookingRepository.findAllByOrderByCreatedAtDesc());
    }

    @GetMapping("/owner-bookings")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<?> getOwnerBookings() {
        String userId = getUserId();
        return ResponseEntity.ok(bookingRepository.findBySubCourtFieldOptionFieldOwnerIdOrderByCreatedAtDesc(userId));
    }

    @GetMapping("/my-bookings")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getMyBookings() {
        String userId = getUserId();
        return ResponseEntity.ok(bookingRepository.findByUserIdOrderByBookingDateDesc(userId));
    }

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> createBooking(@RequestBody BookingRequest model) {
        String userId = getUserId();
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User not found");

        Optional<SubCourt> subCourtOpt = subCourtRepository.findById(model.getSubCourtId());
        if (subCourtOpt.isEmpty()) return ResponseEntity.status(HttpStatus.NOT_FOUND).body("SubCourt not found");
        
        SubCourt subCourt = subCourtOpt.get();
        if (model.getStartTime().isAfter(model.getEndTime()) || model.getStartTime().equals(model.getEndTime())) {
            return ResponseEntity.badRequest().body("End time must be after start time");
        }

        boolean conflict = bookingRepository.existsBySubCourtIdAndBookingDateAndStatusNotAndStartTimeLessThanAndEndTimeGreaterThan(
            model.getSubCourtId(), model.getBookingDate(), "Cancelled", model.getEndTime(), model.getStartTime()
        );
        if (conflict) return ResponseEntity.badRequest().body("Time slot is already booked.");

        LocalTime currentBlockStart = model.getStartTime();
        BigDecimal totalPrice = BigDecimal.ZERO;

        while (currentBlockStart.isBefore(model.getEndTime())) {
            LocalTime currentBlockEnd = currentBlockStart.plusMinutes(30);
            if (currentBlockEnd.isAfter(model.getEndTime())) {
                currentBlockEnd = model.getEndTime();
            }

            boolean isPeak = false;
            FieldOption fo = subCourt.getFieldOption();
            if (fo.getPeakStartTime() != null && fo.getPeakEndTime() != null) {
                if (!currentBlockStart.isBefore(fo.getPeakStartTime()) && currentBlockStart.isBefore(fo.getPeakEndTime())) {
                    isPeak = true;
                }
            }

            BigDecimal half = new BigDecimal("2");
            if (isPeak && fo.getPeakHourPrice() != null) {
                totalPrice = totalPrice.add(fo.getPeakHourPrice().divide(half, java.math.RoundingMode.HALF_UP));
            } else {
                totalPrice = totalPrice.add(fo.getPrice().divide(half, java.math.RoundingMode.HALF_UP));
            }

            currentBlockStart = currentBlockEnd;
        }

        Booking booking = new Booking();
        booking.setUser(user);
        booking.setSubCourt(subCourt);
        booking.setBookingDate(model.getBookingDate());
        booking.setStartTime(model.getStartTime());
        booking.setEndTime(model.getEndTime());
        booking.setStatus("Pending");
        booking.setPaymentMethod(model.getPaymentMethod());
        booking.setTotalPrice(totalPrice);
        booking.setCreatedAt(LocalDateTime.now());

        bookingRepository.save(booking);

        messagingTemplate.convertAndSend("/topic/bookings", booking);

        return ResponseEntity.status(HttpStatus.CREATED).body(booking);
    }

    @GetMapping("/available-slots")
    public ResponseEntity<?> getAvailableSlots(@RequestParam Integer fieldId, @RequestParam LocalDate date) {
        List<Booking> bookedSlots = bookingRepository.findBySubCourtFieldOptionFieldIdAndBookingDateAndStatusNot(fieldId, date, "Cancelled");
        List<Map<String, Object>> result = new ArrayList<>();
        
        for (Booking b : bookedSlots) {
            Map<String, Object> map = new HashMap<>();
            map.put("subCourtId", b.getSubCourt().getId());
            map.put("startTime", b.getStartTime());
            map.put("endTime", b.getEndTime());
            map.put("SubCourtId", b.getSubCourt().getId());
            map.put("StartTime", b.getStartTime());
            map.put("EndTime", b.getEndTime());
            result.add(map);
        }

        List<SubCourt> subCourts = subCourtRepository.findByFieldOptionFieldIdAndStatusNot(fieldId, "Inactive");
        for (SubCourt sc : subCourts) {
            boolean isIndefinite = "Maintenance".equals(sc.getStatus()) && sc.getMaintenanceStartDate() == null;
            boolean isScheduled = sc.getMaintenanceStartDate() != null && sc.getMaintenanceEndDate() != null &&
                !date.isBefore(sc.getMaintenanceStartDate()) && !date.isAfter(sc.getMaintenanceEndDate());
                
            if (isIndefinite || isScheduled) {
                Map<String, Object> map = new HashMap<>();
                map.put("subCourtId", sc.getId());
                map.put("startTime", LocalTime.MIN);
                map.put("endTime", LocalTime.MAX);
                map.put("SubCourtId", sc.getId());
                map.put("StartTime", LocalTime.MIN);
                map.put("EndTime", LocalTime.MAX);
                result.add(map);
            }
        }
        return ResponseEntity.ok(result);
    }

    @PutMapping("/{id}/cancel")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> cancelBooking(@PathVariable Integer id) {
        String userId = getUserId();
        Optional<Booking> bookingOpt = bookingRepository.findById(id);
        if (bookingOpt.isEmpty()) return ResponseEntity.notFound().build();
        Booking booking = bookingOpt.get();

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        boolean isAdmin = auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        
        if (!booking.getUser().getId().equals(userId) && !isAdmin) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        if ("Cancelled".equals(booking.getStatus())) {
            return ResponseEntity.badRequest().body("Booking is already cancelled.");
        }

        LocalDateTime bookingDateTime = LocalDateTime.of(booking.getBookingDate(), booking.getStartTime());
        if (Duration.between(LocalDateTime.now(), bookingDateTime).toHours() < 24) {
            return ResponseEntity.badRequest().body("Quá thời hạn tự hủy (cần báo trước 24 tiếng). Vui lòng gọi điện trực tiếp cho Chủ sân để được hỗ trợ hủy/đổi lịch.");
        }

        booking.setStatus("Cancelled");
        bookingRepository.save(booking);

        Map<String, Object> update = new HashMap<>();
        update.put("id", id);
        update.put("status", "Cancelled");
        messagingTemplate.convertAndSend("/topic/bookings", update);

        Map<String, String> res = new HashMap<>();
        res.put("Status", "Success");
        res.put("Message", "Booking cancelled.");
        return ResponseEntity.ok(res);
    }

    public static class UpdateStatusRequest {
        private String status;
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
    public ResponseEntity<?> updateStatus(@PathVariable Integer id, @RequestBody UpdateStatusRequest request) {
        String userId = getUserId();
        Optional<Booking> bookingOpt = bookingRepository.findById(id);
        if (bookingOpt.isEmpty()) return ResponseEntity.notFound().build();
        Booking booking = bookingOpt.get();

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        boolean isAdmin = auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));

        if (!isAdmin && !booking.getSubCourt().getFieldOption().getField().getOwner().getId().equals(userId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        List<String> validStatuses = Arrays.asList("Pending", "Confirmed", "Cancelled");
        if (!validStatuses.contains(request.getStatus())) {
            return ResponseEntity.badRequest().body("Invalid status.");
        }

        booking.setStatus(request.getStatus());
        bookingRepository.save(booking);

        Map<String, Object> update = new HashMap<>();
        update.put("id", id);
        update.put("status", request.getStatus());
        messagingTemplate.convertAndSend("/topic/bookings", update);

        Map<String, String> res = new HashMap<>();
        res.put("Status", "Success");
        res.put("Message", "Booking status updated to " + request.getStatus() + ".");
        return ResponseEntity.ok(res);
    }
}
