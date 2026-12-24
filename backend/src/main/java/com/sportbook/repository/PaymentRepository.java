package com.sportbook.repository;

import com.sportbook.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Integer> {
    Optional<Payment> findByMomoTransactionId(String momoTransactionId);
}
