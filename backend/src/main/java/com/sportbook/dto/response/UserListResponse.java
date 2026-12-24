package com.sportbook.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserListResponse {
    private String id;
    private String userName;
    private String email;
    private String fullName;
    private String phoneNumber;
    private List<String> roles;
    @JsonProperty("isLocked")
    private boolean isLocked;
}
