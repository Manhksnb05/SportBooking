package com.sportbook.controller;

import com.sportbook.dto.request.ReviewRequest;
import com.sportbook.entity.Field;
import com.sportbook.entity.Review;
import com.sportbook.entity.User;
import com.sportbook.repository.BookingRepository;
import com.sportbook.repository.FieldRepository;
import com.sportbook.repository.ReviewRepository;
import com.sportbook.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/Reviews")
public class ReviewController {

    @Autowired
    private ReviewRepository reviewRepository;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private FieldRepository fieldRepository;

    @GetMapping("/field/{fieldId}")
    public ResponseEntity<List<Review>> getFieldReviews(@PathVariable Integer fieldId) {
        List<Review> reviews = reviewRepository.findByFieldId(fieldId);
        reviews.sort((r1, r2) -> r2.getCreatedAt().compareTo(r1.getCreatedAt()));
        return ResponseEntity.ok(reviews);
    }

    @PostMapping
    public ResponseEntity<?> createReview(@RequestBody ReviewRequest model, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        
        String userId = authentication.getName();
        User user = userRepository.findByEmail(userId).orElse(null);
        if (user == null) {
            user = userRepository.findById(userId).orElse(null);
            if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        // Check if user has booked this field
        boolean hasBooked = bookingRepository.existsByUserIdAndSubCourtFieldOptionFieldIdAndStatusNot(user.getId(), model.getFieldId(), "Cancelled");
        if (!hasBooked) {
            return ResponseEntity.badRequest().body(Map.of("message", "Bạn chỉ có thể đánh giá những sân mà bạn đã từng đặt."));
        }

        Field field = fieldRepository.findById(model.getFieldId()).orElse(null);
        if (field == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Field not found"));
        }

        Review review = Review.builder()
                .user(user)
                .field(field)
                .rating(model.getRating())
                .comment(model.getComment())
                .createdAt(LocalDateTime.now())
                .build();

        reviewRepository.save(review);
        return ResponseEntity.status(HttpStatus.CREATED).body(review);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateReview(@PathVariable Integer id, @RequestBody ReviewRequest model, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        
        String userId = authentication.getName();
        User user = userRepository.findByEmail(userId).orElse(null);
        if (user == null) user = userRepository.findById(userId).orElse(null);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();

        Review review = reviewRepository.findById(id).orElse(null);
        if (review == null) return ResponseEntity.notFound().build();

        if (!review.getUser().getId().equals(user.getId())) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();

        review.setRating(model.getRating());
        review.setComment(model.getComment());
        reviewRepository.save(review);

        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteReview(@PathVariable Integer id, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        
        String userId = authentication.getName();
        User user = userRepository.findByEmail(userId).orElse(null);
        if (user == null) user = userRepository.findById(userId).orElse(null);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();

        Review review = reviewRepository.findById(id).orElse(null);
        if (review == null) return ResponseEntity.notFound().build();

        if (!review.getUser().getId().equals(user.getId())) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();

        reviewRepository.delete(review);
        return ResponseEntity.noContent().build();
    }
}
