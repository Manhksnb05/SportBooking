package com.sportbook.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sportbook.entity.Field;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.util.Pair;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class GeminiService {

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    @Value("${app.gemini.api-key}")
    private String geminiApiKey;

    public Pair<String, String> getRealWeatherAndGoodSlotsAsync(LocalDate date, LocalTime startTime, String availableSlots) {
        String url = "https://api.open-meteo.com/v1/forecast?latitude=10.8231&longitude=106.6297&hourly=temperature_2m,precipitation_probability,relative_humidity_2m,wind_speed_10m&timezone=Asia%2FBangkok&forecast_days=14";
        try {
            ResponseEntity<String> response = restTemplate.getForEntity(url, String.class);
            JsonNode root = objectMapper.readTree(response.getBody());
            JsonNode hourly = root.path("hourly");
            JsonNode times = hourly.path("time");
            JsonNode temps = hourly.path("temperature_2m");
            JsonNode rains = hourly.path("precipitation_probability");
            JsonNode humidities = hourly.path("relative_humidity_2m");
            JsonNode winds = hourly.path("wind_speed_10m");

            String targetTime = date.toString() + "T" + startTime.toString();
            if (targetTime.length() == 16) {
                targetTime += ":00"; 
            }
            if (targetTime.length() == 19) {
                targetTime = targetTime.substring(0, 16); 
            }

            String realWeather = "Không có dữ liệu thời tiết.";
            StringBuilder goodSlots = new StringBuilder();

            for (int i = 0; i < times.size(); i++) {
                String time = times.get(i).asText();
                double temp = temps.get(i).asDouble();
                double rain = rains.get(i).asDouble();
                double humidity = humidities.get(i).asDouble();
                double wind = winds.get(i).asDouble();

                if (time.equals(targetTime)) {
                    realWeather = String.format("Nhiệt độ: %.1f°C, Khả năng mưa: %.0f%%, Độ ẩm: %.0f%%, Gió: %.1f km/h",
                            temp, rain, humidity, wind);
                }

                if (temp <= 32 && rain <= 40) {
                    goodSlots.append(time).append(" ");
                }
            }

            return Pair.of(realWeather, goodSlots.toString().trim());
        } catch (Exception e) {
            log.error("Error fetching weather data", e);
            return Pair.of("Không thể lấy dữ liệu thời tiết.", "");
        }
    }

    public String getWeatherAndSuitabilityAdvice(String sportType, LocalDate date, LocalTime startTime, String availableSlots) {
        Pair<String, String> weatherData = getRealWeatherAndGoodSlotsAsync(date, startTime, availableSlots);
        String realWeather = weatherData.getFirst();
        String goodWeatherSlots = weatherData.getSecond();

        String prompt = String.format(
                "Bạn là chuyên gia tư vấn thể thao. Khách muốn chơi %s vào %s lúc %s.\n" +
                "Thời tiết thực tế lúc đó: %s.\n" +
                "Các khung giờ thời tiết đẹp (nhiệt độ <= 32°C, mưa <= 40%%): %s.\n" +
                "Các khung giờ sân còn trống: %s.\n" +
                "Hãy đưa ra lời khuyên ngắn gọn (dưới 100 chữ) xem thời tiết có phù hợp không, và gợi ý khung giờ tốt nhất (vừa thời tiết đẹp vừa còn sân).",
                sportType, date, startTime, realWeather, goodWeatherSlots, availableSlots);

        String fallback = String.format("Thời tiết dự kiến vào %s lúc %s: %s. Khung giờ này phù hợp để chơi %s!", date, startTime, realWeather, sportType);
        return callGemini(prompt, fallback);
    }

    public String chatWithGeminiAsync(String userMessage, List<Field> contextFields) {
        StringBuilder context = new StringBuilder("Thông tin các sân thể thao hiện có:\n");
        StringBuilder fallbackBuilder = new StringBuilder("Hiện tại hệ thống SportBook đang có các sân sau:\n");
        for (Field f : contextFields) {
            context.append(String.format("- Sân %s, mô tả: %s, sđt: %s\n", f.getName(), f.getDescription(), f.getContactPhone()));
            fallbackBuilder.append(String.format("• %s (SĐT: %s) - %s\n", f.getName(), f.getContactPhone(), f.getDescription()));
        }
        fallbackBuilder.append("Bạn có thể chọn sân ở trang chủ để xem giá chi tiết và đặt lịch ngay!");

        String prompt = String.format("Bạn là trợ lý AI của hệ thống SportBook. Dưới đây là thông tin sân:\n%s\nKhách hỏi: %s\nHãy trả lời thân thiện và ngắn gọn.", context.toString(), userMessage);
        return callGemini(prompt, fallbackBuilder.toString());
    }

    private String callGemini(String prompt, String fallbackMessage) {
        String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=" + geminiApiKey;

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(Map.of("text", prompt)))
                ),
                "generationConfig", Map.of(
                        "maxOutputTokens", 1024,
                        "temperature", 0.3
                )
        );

        HttpHeaders headers = new HttpHeaders();
        headers.set("Content-Type", "application/json");

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

        int maxRetries = 1;
        int delay = 1500;

        for (int i = 0; i <= maxRetries; i++) {
            try {
                ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.POST, entity, String.class);
                JsonNode root = objectMapper.readTree(response.getBody());
                String text = root.path("candidates").get(0).path("content").path("parts").get(0).path("text").asText();
                if (text != null && !text.isBlank()) {
                    return text;
                }
            } catch (Exception e) {
                if (i == maxRetries || (e.getMessage() != null && !e.getMessage().contains("503"))) {
                    log.error("Error calling Gemini API, using smart DB fallback", e);
                    return fallbackMessage;
                }
                try {
                    Thread.sleep(delay);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                }
            }
        }
        return fallbackMessage;
    }
}
