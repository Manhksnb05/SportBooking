package com.sportbook.repository;

import com.sportbook.entity.FieldImage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FieldImageRepository extends JpaRepository<FieldImage, Integer> {
    List<FieldImage> findByFieldId(Integer fieldId);
}
