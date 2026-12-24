package com.sportbook.repository;

import com.sportbook.entity.FieldOption;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FieldOptionRepository extends JpaRepository<FieldOption, Integer> {
    List<FieldOption> findByFieldId(Integer fieldId);
}
