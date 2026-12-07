package com.pidecerca.backend.service;

import com.pidecerca.backend.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class ConfirmadorCorreo {

    private final VerificadorSupabase verificador;
    private final boolean exigir;

    public ConfirmadorCorreo(VerificadorSupabase verificador,
                             @Value("${pidecerca.correo.exigir-codigo:false}") boolean exigir) {
        this.verificador = verificador;
        this.exigir = exigir;
    }

    public void exigir(String correo, String codigoToken) {
        if (!exigir) {
            return;
        }
        confirmar(correo, codigoToken);
    }

    public void confirmar(String correo, String codigoToken) {
        String esperado = AuthService.normalizarCorreo(correo);

        if (esperado == null || AuthService.texto(codigoToken) == null) {
            throw ApiException.solicitudInvalida("Confirma tu correo con el código que te enviamos");
        }

        VerificadorSupabase.Persona persona = verificador.verificar(codigoToken.trim());

        if (!esperado.equals(AuthService.normalizarCorreo(persona.correo()))) {
            throw ApiException.prohibido("El código no corresponde a ese correo");
        }
    }
}
