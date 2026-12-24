package com.sportbook.repository;

import com.sportbook.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Integer> {
    List<Review> findByFieldId(Integer fieldId);
    List<Review> findByUserIdAndFieldId(String userId, Integer fieldId);
}
