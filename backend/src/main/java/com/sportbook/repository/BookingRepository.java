package com.sportbook.repository;

import com.sportbook.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Integer> {
    List<Booking> findByUserId(String userId);
    List<Booking> findBySubCourtId(Integer subCourtId);
    List<Booking> findByBookingDateAndSubCourtIdAndStatusNot(LocalDate bookingDate, Integer subCourtId, String status);
    List<Booking> findBySubCourtIdAndStatusNot(Integer subCourtId, String status);

    List<Booking> findAllByOrderByCreatedAtDesc();
    List<Booking> findBySubCourtFieldOptionFieldOwnerIdOrderByCreatedAtDesc(String ownerId);
    List<Booking> findByUserIdOrderByBookingDateDesc(String userId);
    boolean existsBySubCourtIdAndBookingDateAndStatusNotAndStartTimeLessThanAndEndTimeGreaterThan(
        Integer subCourtId, LocalDate bookingDate, String status, LocalTime endTime, LocalTime startTime
    );
    List<Booking> findBySubCourtFieldOptionFieldIdAndBookingDateAndStatusNot(Integer fieldId, LocalDate bookingDate, String status);
    
    boolean existsByUserIdAndSubCourtFieldOptionFieldIdAndStatusNot(String userId, Integer fieldId, String status);
}
