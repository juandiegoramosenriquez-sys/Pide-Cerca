package com.pidecerca.backend.dto;

import com.pidecerca.backend.entity.Negocio;

public record CuentaPuestoRequest(
        String codigoToken,
        String password,
        Negocio negocio,
        CobrosRequest cobros) {
}
