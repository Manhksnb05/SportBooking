package com.sportbook.dto.request;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateSubCourtStatusRequest {
    private String status;
    private LocalDate maintenanceStartDate;
    private LocalDate maintenanceEndDate;
}
