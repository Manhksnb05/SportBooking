package com.sportbook.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Incident {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    private String title;
    private String description;

    @Builder.Default
    private String status = "Pending";

    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @OneToMany(mappedBy = "incident", cascade = CascadeType.ALL)
    private List<IncidentImage> images;

    @OneToMany(mappedBy = "incident", cascade = CascadeType.ALL)
    private List<IncidentMessage> messages;
}
