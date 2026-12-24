package com.sportbook.controller;

import com.sportbook.entity.*;
import com.sportbook.repository.*;
import com.sportbook.dto.request.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/FieldOptions")
public class FieldOptionController {
    private final FieldOptionRepository fieldOptionRepository;
    private final SubCourtRepository subCourtRepository;
    private final BookingRepository bookingRepository;

    public FieldOptionController(FieldOptionRepository fieldOptionRepository, SubCourtRepository subCourtRepository, BookingRepository bookingRepository) {
        this.fieldOptionRepository = fieldOptionRepository;
        this.subCourtRepository = subCourtRepository;
        this.bookingRepository = bookingRepository;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
    public ResponseEntity<?> createFieldOption(@RequestBody CreateFieldOptionRequest model) {
        FieldOption fo = new FieldOption();
        
        Field field = new Field();
        field.setId(model.getFieldId());
        fo.setField(field);

        Category cat = new Category();
        cat.setId(model.getCategoryId());
        fo.setCategory(cat);

        fo.setPrice(model.getPrice());
        fo.setPeakHourPrice(model.getPeakHourPrice());
        fo.setPeakStartTime(model.getPeakStartTime());
        fo.setPeakEndTime(model.getPeakEndTime());
        fo.setOperatingHours(model.getOperatingHours());
        fieldOptionRepository.save(fo);

        for (int i = 1; i <= model.getQuantity(); i++) {
            SubCourt sc = new SubCourt();
            sc.setFieldOption(fo);
            sc.setName("Sân " + i);
            sc.setStatus("Active");
            subCourtRepository.save(sc);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(fo);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
    public ResponseEntity<?> updateFieldOption(@PathVariable Integer id, @RequestBody UpdateFieldOptionRequest model) {
        Optional<FieldOption> foOpt = fieldOptionRepository.findById(id);
        if (foOpt.isEmpty()) return ResponseEntity.notFound().build();
        FieldOption fo = foOpt.get();

        int oldQuantity = subCourtRepository.findByFieldOptionId(id).size();
        fo.setPrice(model.getPrice());
        fo.setPeakHourPrice(model.getPeakHourPrice());
        fo.setPeakStartTime(model.getPeakStartTime());
        fo.setPeakEndTime(model.getPeakEndTime());
        fo.setOperatingHours(model.getOperatingHours());
        fieldOptionRepository.save(fo);

        if (model.getQuantity() > oldQuantity) {
            for (int i = oldQuantity + 1; i <= model.getQuantity(); i++) {
                SubCourt sc = new SubCourt();
                sc.setFieldOption(fo);
                sc.setName("Sân " + i);
                sc.setStatus("Active");
                subCourtRepository.save(sc);
            }
        } else if (model.getQuantity() < oldQuantity) {
            List<SubCourt> subCourts = subCourtRepository.findByFieldOptionIdOrderByIdDesc(id);
            int diff = oldQuantity - model.getQuantity();
            for (int i = 0; i < diff; i++) {
                SubCourt sc = subCourts.get(i);
                List<Booking> bookings = bookingRepository.findBySubCourtIdAndStatusNot(sc.getId(), "Cancelled");
                for (Booking b : bookings) {
                    b.setStatus("Cancelled");
                    bookingRepository.save(b);
                }
                subCourtRepository.delete(sc);
            }
        }
        return ResponseEntity.ok(fo);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
    public ResponseEntity<?> deleteFieldOption(@PathVariable Integer id) {
        Optional<FieldOption> foOpt = fieldOptionRepository.findById(id);
        if (foOpt.isEmpty()) return ResponseEntity.notFound().build();
        List<SubCourt> subCourts = subCourtRepository.findByFieldOptionId(id);
        for (SubCourt sc : subCourts) {
            List<Booking> bookings = bookingRepository.findBySubCourtIdAndStatusNot(sc.getId(), "Cancelled");
            for (Booking b : bookings) {
                b.setStatus("Cancelled");
                bookingRepository.save(b);
            }
        }
        fieldOptionRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
