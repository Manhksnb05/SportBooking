package com.sportbook.websocket;

import org.springframework.context.event.EventListener;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Controller
public class BookingWebSocketController {

    private final SimpMessagingTemplate messagingTemplate;
    // Map of session ID to list of held slots
    private static final Map<String, List<HeldSlotInfo>> heldSlots = new ConcurrentHashMap<>();

    public BookingWebSocketController(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    @MessageMapping("/updateHeldSlots")
    public void updateHeldSlots(@Payload Map<String, Object> payload, SimpMessageHeaderAccessor headerAccessor) {
        String sessionId = headerAccessor.getSessionId();
        String clientId = payload.get("clientId") != null ? payload.get("clientId").toString() : sessionId;
        
        // Extract data from payload
        Object subCourtObj = payload.get("subCourtId");
        Integer subCourtId = subCourtObj instanceof Number ? ((Number) subCourtObj).intValue() : null;
        String date = (String) payload.get("date");
        List<String> slots = (List<String>) payload.get("slots");
        Boolean isOwner = (Boolean) payload.get("isOwner");
        if (isOwner == null) isOwner = false;

        // Clear previous slots for this session
        heldSlots.remove(sessionId);

        // Add new slots if any
        if (slots != null && !slots.isEmpty() && subCourtId != null && date != null) {
            List<HeldSlotInfo> userSlots = new ArrayList<>();
            for (String slot : slots) {
                String key = subCourtId + "_" + date + "_" + slot;
                userSlots.add(new HeldSlotInfo(clientId, key, isOwner));
            }
            heldSlots.put(sessionId, userSlots);
        }

        broadcastHeldSlots();
    }

    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        String sessionId = event.getSessionId();
        if (heldSlots.containsKey(sessionId)) {
            heldSlots.remove(sessionId);
            broadcastHeldSlots();
        }
    }

    private void broadcastHeldSlots() {
        List<HeldSlotInfo> allHeldSlots = heldSlots.values().stream()
                .flatMap(List::stream)
                .collect(Collectors.toList());
        messagingTemplate.convertAndSend("/topic/held-slots-update", allHeldSlots);
    }
}
