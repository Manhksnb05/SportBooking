package com.sportbook.repository;

import com.sportbook.entity.SubCourt;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SubCourtRepository extends JpaRepository<SubCourt, Integer> {
    List<SubCourt> findByFieldOptionId(Integer fieldOptionId);
    List<SubCourt> findByFieldOptionFieldOwnerId(String ownerId);
    List<SubCourt> findByFieldOptionIdOrderByIdDesc(Integer fieldOptionId);
    
    List<SubCourt> findByFieldOptionFieldIdAndStatusNot(Integer fieldId, String status);
}
