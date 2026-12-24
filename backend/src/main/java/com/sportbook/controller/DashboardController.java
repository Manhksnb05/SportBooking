package com.sportbook.controller;

import com.sportbook.dto.response.DashboardStatsResponse;
import com.sportbook.entity.Booking;
import com.sportbook.repository.BookingRepository;
import com.sportbook.repository.FieldRepository;
import com.sportbook.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/Dashboard")
public class DashboardController {

    private final BookingRepository bookingRepository;
    private final FieldRepository fieldRepository;
    private final UserRepository userRepository;

    public DashboardController(BookingRepository bookingRepository, FieldRepository fieldRepository, UserRepository userRepository) {
        this.bookingRepository = bookingRepository;
        this.fieldRepository = fieldRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/stats")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getDashboardStats() {
        // 1. Total Revenue (Confirmed bookings)
        List<Booking> confirmedBookings = bookingRepository.findAll().stream()
                .filter(b -> "Confirmed".equals(b.getStatus()))
                .collect(Collectors.toList());

        BigDecimal totalRevenue = confirmedBookings.stream()
                .map(Booking::getTotalPrice)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // 2. Total Bookings
        long totalBookings = bookingRepository.count();

        // 3. Active Fields
        long activeFields = fieldRepository.count();

        // 4. Total Users
        long totalUsers = userRepository.count();

        // 5. Revenue Data (Last 7 days)
        List<Map<String, Object>> revenueData = new ArrayList<>();
        LocalDate today = LocalDate.now(ZoneOffset.UTC);

        for (int i = 6; i >= 0; i--) {
            LocalDate targetDate = today.minusDays(i);
            LocalDate nextDate = targetDate.plusDays(1);
            
            LocalDateTime targetDateTime = targetDate.atStartOfDay();
            LocalDateTime nextDateTime = nextDate.atStartOfDay();

            BigDecimal dailyRevenue = confirmedBookings.stream()
                    .filter(b -> !b.getCreatedAt().isBefore(targetDateTime) && b.getCreatedAt().isBefore(nextDateTime))
                    .map(Booking::getTotalPrice)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            String dayName = getVietnameseDayName(targetDate.getDayOfWeek());
            String formattedDate = targetDate.format(DateTimeFormatter.ofPattern("dd/MM"));
            
            Map<String, Object> dayData = new HashMap<>();
            dayData.put("name", dayName + " (" + formattedDate + ")");
            dayData.put("revenue", dailyRevenue);
            
            revenueData.add(dayData);
        }

        DashboardStatsResponse response = DashboardStatsResponse.builder()
                .totalRevenue(totalRevenue)
                .totalBookings(totalBookings)
                .activeFields(activeFields)
                .totalUsers(totalUsers)
                .revenueData(revenueData)
                .build();

        return ResponseEntity.ok(response);
    }

    private String getVietnameseDayName(DayOfWeek dayOfWeek) {
        switch (dayOfWeek) {
            case MONDAY: return "T2";
            case TUESDAY: return "T3";
            case WEDNESDAY: return "T4";
            case THURSDAY: return "T5";
            case FRIDAY: return "T6";
            case SATURDAY: return "T7";
            case SUNDAY: return "CN";
            default: return "";
        }
    }
}
