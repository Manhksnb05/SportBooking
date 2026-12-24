package com.sportbook.dto.request;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
import java.time.LocalTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingRequest {
    private int subCourtId;
    private LocalDate bookingDate;
    private LocalTime startTime;
    private LocalTime endTime;
    @Builder.Default
    private String paymentMethod = "AtField";
}
