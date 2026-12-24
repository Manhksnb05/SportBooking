package com.sportbook.repository;

import com.sportbook.entity.IncidentImage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface IncidentImageRepository extends JpaRepository<IncidentImage, Integer> {
    List<IncidentImage> findByIncidentId(Integer incidentId);
}
