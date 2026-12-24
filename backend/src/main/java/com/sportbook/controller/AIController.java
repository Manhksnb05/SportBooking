package com.sportbook.controller;

import com.sportbook.entity.Field;
import com.sportbook.repository.FieldRepository;
import com.sportbook.service.GeminiService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/AI")
@RequiredArgsConstructor
public class AIController {
    
    private final GeminiService geminiService;
    private final FieldRepository fieldRepository;

    @GetMapping("/advice")
    public ResponseEntity<?> getAdvice(
            @RequestParam(required = false) String location,
            @RequestParam(required = false) String sportType,
            @RequestParam(required = false) String date,
            @RequestParam(required = false) String startTime,
            @RequestParam(required = false) String availableSlots) {
        Map<String, String> res = new HashMap<>();
        if (date != null && !date.isBlank() && startTime != null && !startTime.isBlank()) {
            try {
                java.time.LocalDate parsedDate = java.time.LocalDate.parse(date);
                java.time.LocalTime parsedTime = java.time.LocalTime.parse(startTime);
                String sport = (sportType != null && !sportType.isBlank()) ? sportType : "thể thao";
                String slots = availableSlots != null ? availableSlots : "";
                String advice = geminiService.getWeatherAndSuitabilityAdvice(sport, parsedDate, parsedTime, slots);
                res.put("advice", advice);
                return ResponseEntity.ok(res);
            } catch (Exception e) {
                res.put("advice", "Thời tiết hôm nay khá thuận lợi để chơi thể thao. Bạn có thể chọn khung giờ phù hợp.");
                return ResponseEntity.ok(res);
            }
        }
        String place = (location != null && !location.isBlank()) ? location : "khu vực của bạn";
        res.put("advice", "Thời tiết ở " + place + " hôm nay tốt để chơi thể thao.");
        return ResponseEntity.ok(res);
    }

    @PostMapping("/chat")
    public ResponseEntity<?> chat(@RequestBody Map<String, String> request) {
        String userMessage = request.get("message");
        if (userMessage == null || userMessage.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("reply", "Tin nhắn không được để trống."));
        }

        List<Field> allFields = fieldRepository.findAll();
        String aiResponse = geminiService.chatWithGeminiAsync(userMessage, allFields);
        
        Map<String, String> res = new HashMap<>();
        res.put("reply", aiResponse);
        return ResponseEntity.ok(res);
    }
}
