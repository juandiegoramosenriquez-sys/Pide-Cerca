package com.pidecerca.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SuscripcionPushRequest(
        @NotBlank @Size(max = 600) String endpoint,
        @Size(max = 255) String p256dh,
        @Size(max = 100) String auth) {
}
