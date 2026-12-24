package com.sportbook.repository;

import com.sportbook.entity.IncidentMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface IncidentMessageRepository extends JpaRepository<IncidentMessage, Integer> {
    List<IncidentMessage> findByIncidentIdOrderByCreatedAtAsc(Integer incidentId);
}
