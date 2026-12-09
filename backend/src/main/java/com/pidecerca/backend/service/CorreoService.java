package com.pidecerca.backend.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Service
public class CorreoService {

    private static final Logger LOG = LoggerFactory.getLogger(CorreoService.class);

    private final String clave;
    private final String remitente;
    private final RestClient cliente;
    private final ExecutorService ejecutor = Executors.newFixedThreadPool(2, r -> {
        Thread hilo = new Thread(r, "correo");
        hilo.setDaemon(true);
        return hilo;
    });

    public CorreoService(
            @Value("${pidecerca.correo.brevo-clave:}") String clave,
            @Value("${pidecerca.correo.remitente:pidecerca.web@gmail.com}") String remitente) {
        this.clave = clave == null ? "" : clave.trim();
        this.remitente = remitente.trim();

        SimpleClientHttpRequestFactory fabrica = new SimpleClientHttpRequestFactory();
        fabrica.setConnectTimeout(Duration.ofSeconds(5));
        fabrica.setReadTimeout(Duration.ofSeconds(10));
        this.cliente = RestClient.builder().requestFactory(fabrica).build();
    }

    public boolean activo() {
        return !clave.isEmpty();
    }

    public void enviar(String para, String nombre, String responderA, String asunto, String html) {
        if (para == null || para.isBlank() || !para.contains("@")) {
            return;
        }

        if (!activo()) {
            LOG.info("Correo no enviado porque falta BREVO_CLAVE: {}", asunto);
            return;
        }

        ejecutor.execute(() -> {
            try {
                Map<String, Object> cuerpo = new LinkedHashMap<>();
                cuerpo.put("sender", Map.of("name", "PideCerca", "email", remitente));
                cuerpo.put("to", List.of(nombre == null || nombre.isBlank()
                        ? Map.of("email", para.trim())
                        : Map.of("email", para.trim(), "name", nombre.trim())));
                if (responderA != null && responderA.contains("@")) {
                    cuerpo.put("replyTo", Map.of("email", responderA.trim()));
                }
                cuerpo.put("subject", asunto);
                cuerpo.put("htmlContent", html);

                cliente.post()
                        .uri("https://api.brevo.com/v3/smtp/email")
                        .header("api-key", clave)
                        .contentType(MediaType.APPLICATION_JSON)
                        .accept(MediaType.APPLICATION_JSON)
                        .body(cuerpo)
                        .retrieve()
                        .toBodilessEntity();
            } catch (Exception e) {
                LOG.warn("No se pudo enviar el correo '{}': {}", asunto, e.getMessage());
            }
        });
    }
}
