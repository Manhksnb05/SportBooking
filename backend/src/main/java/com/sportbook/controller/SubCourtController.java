package com.sportbook.controller;

import com.sportbook.entity.*;
import com.sportbook.repository.*;
import com.sportbook.dto.request.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/SubCourts")
public class SubCourtController {
    private final SubCourtRepository subCourtRepository;
    private final BookingRepository bookingRepository;

    public SubCourtController(SubCourtRepository subCourtRepository, BookingRepository bookingRepository) {
        this.subCourtRepository = subCourtRepository;
        this.bookingRepository = bookingRepository;
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
    public ResponseEntity<?> changeStatus(@PathVariable Integer id, @RequestBody UpdateSubCourtStatusRequest request) {
        Optional<SubCourt> scOpt = subCourtRepository.findById(id);
        if (scOpt.isEmpty()) return ResponseEntity.notFound().build();
        SubCourt sc = scOpt.get();

        sc.setStatus(request.getStatus());
        sc.setMaintenanceStartDate(request.getMaintenanceStartDate());
        sc.setMaintenanceEndDate(request.getMaintenanceEndDate());
        subCourtRepository.save(sc);

        if ("Maintenance".equals(request.getStatus()) || "Inactive".equals(request.getStatus())) {
            List<Booking> bookings = bookingRepository.findBySubCourtIdAndStatusNot(id, "Cancelled");
            for (Booking b : bookings) {
                if (request.getMaintenanceStartDate() != null && request.getMaintenanceEndDate() != null) {
                    if (!b.getBookingDate().isBefore(request.getMaintenanceStartDate()) && !b.getBookingDate().isAfter(request.getMaintenanceEndDate())) {
                        b.setStatus("Cancelled");
                        bookingRepository.save(b);
                    }
                } else {
                    b.setStatus("Cancelled");
                    bookingRepository.save(b);
                }
            }
        }

        return ResponseEntity.ok(sc);
    }
}
