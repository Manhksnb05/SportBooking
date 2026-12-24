package com.sportbook.repository;

import com.sportbook.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Integer> {
    java.util.Optional<Category> findByName(String name);
}
