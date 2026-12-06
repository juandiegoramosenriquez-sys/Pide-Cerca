package com.pidecerca.backend.service;

import com.pidecerca.backend.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Duration;
import java.util.Map;

@Component
public class VerificadorSupabase {

    public record Persona(String correo, String nombre) {
    }

    private final String url;
    private final String clavePublica;
    private final RestClient cliente;

    public VerificadorSupabase(
            @Value("${pidecerca.supabase.url}") String url,
            @Value("${pidecerca.supabase.clave-publica}") String clavePublica) {
        this.url = url.trim().replaceAll("/+$", "");
        this.clavePublica = clavePublica.trim();

        SimpleClientHttpRequestFactory fabrica = new SimpleClientHttpRequestFactory();
        fabrica.setConnectTimeout(Duration.ofSeconds(5));
        fabrica.setReadTimeout(Duration.ofSeconds(8));
        this.cliente = RestClient.builder().requestFactory(fabrica).build();
    }

    public Persona verificar(String accessToken) {
        if (url.isEmpty() || clavePublica.isEmpty()) {
            throw ApiException.solicitudInvalida("El ingreso con Google todavía no está configurado");
        }

        Map<?, ?> usuario;

        try {
            usuario = cliente.get()
                    .uri(url + "/auth/v1/user")
                    .header("apikey", clavePublica)
                    .header("Authorization", "Bearer " + accessToken)
                    .retrieve()
                    .body(Map.class);
        } catch (RestClientException | IllegalArgumentException e) {
            throw ApiException.prohibido("No pudimos confirmar tu cuenta de Google. Inténtalo otra vez");
        }

        return leer(usuario);
    }

    static Persona leer(Map<?, ?> usuario) {
        if (usuario == null || !(usuario.get("email") instanceof String correo)
                || usuario.get("email_confirmed_at") == null) {
            throw ApiException.prohibido("Tu correo no está confirmado");
        }

        String nombre = null;

        if (usuario.get("user_metadata") instanceof Map<?, ?> datos && datos.get("full_name") instanceof String completo) {
            nombre = completo;
        }

        return new Persona(correo, nombre);
    }
}
