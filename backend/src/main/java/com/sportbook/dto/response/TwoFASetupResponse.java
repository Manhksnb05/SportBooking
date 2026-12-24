package com.sportbook.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TwoFASetupResponse {
    private String qrCodeSetupImageUrl;
    private String manualEntryKey;
}
