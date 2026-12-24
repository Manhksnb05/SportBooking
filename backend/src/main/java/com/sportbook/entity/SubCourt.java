package com.sportbook.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SubCourt {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "field_option_id")
    @JsonIgnore
    private FieldOption fieldOption;

    private String name;
    
    @Builder.Default
    private String status = "Active";
    
    private LocalDate maintenanceStartDate;
    private LocalDate maintenanceEndDate;
}
