package com.sportbook.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.List;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FieldOption {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "field_id")
    @JsonIgnore
    private Field field;

    @ManyToOne
    @JoinColumn(name = "category_id")
    private Category category;

    private BigDecimal price;
    private String operatingHours;
    private LocalTime peakStartTime;
    private LocalTime peakEndTime;
    private BigDecimal peakHourPrice;

    @OneToMany(mappedBy = "fieldOption", cascade = CascadeType.ALL)
    private List<SubCourt> subCourts;
}
