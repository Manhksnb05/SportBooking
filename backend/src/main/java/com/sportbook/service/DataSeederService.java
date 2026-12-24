package com.sportbook.service;

import com.sportbook.entity.*;
import com.sportbook.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataSeederService implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final FieldRepository fieldRepository;
    private final BookingRepository bookingRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        log.info("Starting DataSeederService...");
        
        // Seed Users
        if (userRepository.count() == 0) {
            String adminEmail = "manhksnb05@gmail.com";
            User admin = User.builder()
                    .id(UUID.randomUUID().toString())
                    .email(adminEmail)
                    .fullName("Admin System")
                    .passwordHash(passwordEncoder.encode("123456"))
                    .roles(Set.of(Role.ADMIN))
                    .build();
            userRepository.save(admin);

            String[] usersToSeed = {"khachhang1@gmail.com", "khachhang2@gmail.com"};
            for (String uEmail : usersToSeed) {
                User u = User.builder()
                        .id(UUID.randomUUID().toString())
                        .email(uEmail)
                        .fullName("Khách Hàng")
                        .passwordHash(passwordEncoder.encode("User@123"))
                        .roles(Set.of(Role.USER))
                        .build();
                userRepository.save(u);
            }
            log.info("Users seeded.");
        }

        // Seed Fields and Categories
        if (fieldRepository.count() == 0) {
            Category catBongDa = new Category(); catBongDa.setName("Bóng đá");
            Category catCauLong = new Category(); catCauLong.setName("Cầu lông");
            Category catTennis = new Category(); catTennis.setName("Tennis");
            Category catBongRo = new Category(); catBongRo.setName("Bóng rổ");
            categoryRepository.saveAll(List.of(catBongDa, catCauLong, catTennis, catBongRo));

            User adminUser = userRepository.findByEmail("manhksnb05@gmail.com").orElseThrow();

            Field field1 = new Field();
            field1.setName("Sân Bóng đá Mini Chảo Lửa");
            field1.setDescription("Sân cỏ nhân tạo 7 người cao cấp, mặt cỏ mới chuẩn FIFA, hệ thống đèn chiếu sáng LED ban đêm cực sáng.");
            field1.setImageUrl("https://images.unsplash.com/photo-1575361204480-aadea25e6e68?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80");
            field1.setContactPhone("0901234567");
            field1.setOwner(adminUser);
            
            FieldOption opt1 = new FieldOption();
            opt1.setCategory(catBongDa);
            opt1.setPrice(new BigDecimal("300000"));
            opt1.setField(field1);
            
            SubCourt sub11 = new SubCourt(); sub11.setName("Sân 1"); sub11.setFieldOption(opt1);
            SubCourt sub12 = new SubCourt(); sub12.setName("Sân 2"); sub12.setFieldOption(opt1);
            opt1.setSubCourts(List.of(sub11, sub12));
            field1.setFieldOptions(List.of(opt1));
            
            Field field2 = new Field();
            field2.setName("Sân Cầu Lông Kỳ Hòa");
            field2.setDescription("Sân cầu lông trong nhà mặt thảm tổng hợp đạt chuẩn thi đấu, không gian thoáng mát, có điều hòa.");
            field2.setImageUrl("https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80");
            field2.setContactPhone("0987654321");
            field2.setOwner(adminUser);
            
            FieldOption opt2 = new FieldOption();
            opt2.setCategory(catCauLong);
            opt2.setPrice(new BigDecimal("120000"));
            opt2.setField(field2);
            
            SubCourt sub21 = new SubCourt(); sub21.setName("Sân 1"); sub21.setFieldOption(opt2);
            SubCourt sub22 = new SubCourt(); sub22.setName("Sân 2"); sub22.setFieldOption(opt2);
            opt2.setSubCourts(List.of(sub21, sub22));
            field2.setFieldOptions(List.of(opt2));

            fieldRepository.saveAll(List.of(field1, field2));
            log.info("Fields and Categories seeded.");
        }

        // Seed Bookings
        if (bookingRepository.count() == 0) {
            User kh1 = userRepository.findByEmail("khachhang1@gmail.com").orElse(null);
            if (kh1 != null) {
                Field f1 = fieldRepository.findAll().stream().filter(f -> f.getName().contains("Mini Chảo Lửa")).findFirst().orElse(null);
                Field f2 = fieldRepository.findAll().stream().filter(f -> f.getName().contains("Kỳ Hòa")).findFirst().orElse(null);
                
                if (f1 != null && f2 != null) {
                    SubCourt subCourt1 = f1.getFieldOptions().get(0).getSubCourts().get(0);
                    SubCourt subCourt2 = f2.getFieldOptions().get(0).getSubCourts().get(0);

                    Booking b1 = new Booking();
                    b1.setUser(kh1);
                    b1.setSubCourt(subCourt1);
                    b1.setBookingDate(LocalDate.now().minusDays(2));
                    b1.setStartTime(LocalTime.of(18, 0));
                    b1.setEndTime(LocalTime.of(19, 30));
                    b1.setStatus("Confirmed");
                    b1.setPaymentMethod("Momo");
                    b1.setTotalPrice(new BigDecimal("450000"));
                    b1.setCreatedAt(LocalDateTime.now().minusDays(3));

                    Booking b2 = new Booking();
                    b2.setUser(kh1);
                    b2.setSubCourt(subCourt2);
                    b2.setBookingDate(LocalDate.now().minusDays(1));
                    b2.setStartTime(LocalTime.of(19, 0));
                    b2.setEndTime(LocalTime.of(21, 0));
                    b2.setStatus("Cancelled");
                    b2.setPaymentMethod("AtField");
                    b2.setTotalPrice(new BigDecimal("240000"));
                    b2.setCreatedAt(LocalDateTime.now().minusDays(2));

                    Booking b3 = new Booking();
                    b3.setUser(kh1);
                    b3.setSubCourt(subCourt1);
                    b3.setBookingDate(LocalDate.now().plusDays(1));
                    b3.setStartTime(LocalTime.of(20, 0));
                    b3.setEndTime(LocalTime.of(21, 30));
                    b3.setStatus("Pending");
                    b3.setPaymentMethod("AtField");
                    b3.setTotalPrice(new BigDecimal("450000"));
                    b3.setCreatedAt(LocalDateTime.now());

                    bookingRepository.saveAll(List.of(b1, b2, b3));
                    log.info("Bookings seeded.");
                }
            }
        }
        
        log.info("DataSeederService completed.");
    }
}
