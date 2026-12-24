package com.sportbook.dto.request;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateFieldOptionRequest {
    private Integer fieldId;
    private Integer categoryId;
    private BigDecimal price;
    private String operatingHours;
    private LocalTime peakStartTime;
    private LocalTime peakEndTime;
    private BigDecimal peakHourPrice;
    private int quantity;
}
