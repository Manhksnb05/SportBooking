package com.sportbook.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RegistrationFieldOption {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "request_id")
    @JsonIgnore
    private OwnerRegistrationRequest request;

    @ManyToOne
    @JoinColumn(name = "category_id")
    private Category category;

    private Integer quantity;
    private BigDecimal price;
    private String imageUrl;
    private String operatingHours;
}
