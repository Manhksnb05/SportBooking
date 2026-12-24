package com.sportbook.repository;

import com.sportbook.entity.RegistrationFieldOption;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RegistrationFieldOptionRepository extends JpaRepository<RegistrationFieldOption, Integer> {
    List<RegistrationFieldOption> findByRequestId(Integer requestId);
}
