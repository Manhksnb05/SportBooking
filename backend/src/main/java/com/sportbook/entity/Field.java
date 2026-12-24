package com.sportbook.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.util.List;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Field {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;
    private String name;
    private String description;
    private String address;
    private String imageUrl;
    private String googleMapLink;
    private String contactPhone;

    @ManyToOne
    @JoinColumn(name = "owner_id")
    @JsonIgnore
    private User owner;

    @OneToMany(mappedBy = "field", cascade = CascadeType.ALL)
    private List<FieldImage> images;

    @OneToMany(mappedBy = "field", cascade = CascadeType.ALL)
    private List<FieldOption> fieldOptions;

    @OneToMany(mappedBy = "field", cascade = CascadeType.ALL)
    private List<Review> reviews;

    @Transient
    private double rating;

    @Transient
    private int reviewCount;
}
