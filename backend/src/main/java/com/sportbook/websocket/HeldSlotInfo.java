package com.sportbook.websocket;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class HeldSlotInfo {
    private String connectionId;
    private String key;
    private boolean isOwner;
}
