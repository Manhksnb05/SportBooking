package com.sportbook.repository;

import com.sportbook.entity.Field;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FieldRepository extends JpaRepository<Field, Integer> {
    List<Field> findByOwnerId(String ownerId);
    List<Field> findByNameContainingIgnoreCase(String name);
    boolean existsByAddress(String address);
}
