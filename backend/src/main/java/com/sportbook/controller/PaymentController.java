package com.sportbook.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/Payments")
public class PaymentController {
    
    @PostMapping("/create-url/{bookingId}")
    public ResponseEntity<?> createPaymentUrl(@PathVariable Long bookingId) {
        Map<String, String> res = new HashMap<>();
        res.put("payUrl", "https://test-payment.momo.vn/v2/gateway/pay?bookingId=" + bookingId);
        return ResponseEntity.ok(res);
    }

    @PostMapping("/momo-return")
    public ResponseEntity<?> momoReturn(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(Collections.singletonMap("Status", "Success"));
    }

    @PostMapping("/ipn")
    public ResponseEntity<?> momoIpn(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(Collections.singletonMap("Status", "Success"));
    }
}
