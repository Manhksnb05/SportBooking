package com.sportbook.service;

import com.sportbook.entity.SubCourt;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalTime;

@Service
public class BookingService {

    public BigDecimal calculateTotalPrice(SubCourt subCourt, LocalTime startTime, LocalTime endTime) {
        BigDecimal basePrice = subCourt.getFieldOption().getPrice();
        BigDecimal totalPrice = BigDecimal.ZERO;

        LocalTime current = startTime;
        while (current.isBefore(endTime)) {
            LocalTime next = current.plusMinutes(30);
            if (next.isAfter(endTime)) {
                next = endTime;
            }

            long minutes = Duration.between(current, next).toMinutes();
            BigDecimal blockPrice = basePrice.multiply(BigDecimal.valueOf(minutes)).divide(BigDecimal.valueOf(60), 2, java.math.RoundingMode.HALF_UP);
            
            // Apply peak pricing if needed (e.g. 17:00 to 21:00)
            if ((current.isAfter(LocalTime.of(16, 59)) && current.isBefore(LocalTime.of(21, 1)))) {
                blockPrice = blockPrice.multiply(BigDecimal.valueOf(1.2)); // 20% peak surge
            }
            
            totalPrice = totalPrice.add(blockPrice);
            current = next;
        }

        return totalPrice;
    }
}
