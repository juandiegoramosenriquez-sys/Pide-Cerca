package com.pidecerca.backend.dto;

public record RegistroRequest(
        String nombre,
        String apellido,
        String correo,
        String password,
        String telefono,
        Boolean aceptoPrivacidad,
        String codigoToken) {

    public RegistroRequest conPassword(String nueva) {
        return new RegistroRequest(nombre, apellido, correo, nueva, telefono, aceptoPrivacidad, codigoToken);
    }
}
