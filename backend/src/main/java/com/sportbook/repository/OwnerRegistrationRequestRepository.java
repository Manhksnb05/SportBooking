package com.sportbook.repository;

import com.sportbook.entity.OwnerRegistrationRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface OwnerRegistrationRequestRepository extends JpaRepository<OwnerRegistrationRequest, Integer> {
    List<OwnerRegistrationRequest> findByUserId(String userId);
}
