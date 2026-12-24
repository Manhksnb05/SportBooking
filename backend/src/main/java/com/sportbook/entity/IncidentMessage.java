package com.sportbook.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IncidentMessage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "incident_id")
    @JsonIgnore
    private Incident incident;

    @ManyToOne
    @JoinColumn(name = "sender_id")
    private User sender;

    private String message;

    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
