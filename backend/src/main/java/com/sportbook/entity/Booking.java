package com.sportbook.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Booking {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne
    @JoinColumn(name = "sub_court_id")
    private SubCourt subCourt;

    private LocalDate bookingDate;
    private LocalTime startTime;
    private LocalTime endTime;

    @Builder.Default
    private String status = "Pending";

    @Builder.Default
    private String paymentMethod = "AtField";

    private BigDecimal totalPrice;

    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @com.fasterxml.jackson.annotation.JsonProperty("fieldName")
    public String getFieldName() {
        if (subCourt != null && subCourt.getFieldOption() != null && subCourt.getFieldOption().getField() != null) {
            return subCourt.getFieldOption().getField().getName();
        }
        return null;
    }

    @com.fasterxml.jackson.annotation.JsonProperty("categoryName")
    public String getCategoryName() {
        if (subCourt != null && subCourt.getFieldOption() != null && subCourt.getFieldOption().getCategory() != null) {
            return subCourt.getFieldOption().getCategory().getName();
        }
        return null;
    }
}
