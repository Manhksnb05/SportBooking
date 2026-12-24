package com.sportbook.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GoogleLoginRequest {
    @NotBlank
    @com.fasterxml.jackson.annotation.JsonProperty("TokenId")
    private String tokenId;
    private String email;
    private String name;
    private String picture;
}
