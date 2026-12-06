package com.pidecerca.backend.service;

import com.pidecerca.backend.exception.ApiException;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class LimiteRegistro {

    private static final int MAXIMO = 8;
    private static final Duration VENTANA = Duration.ofHours(1);

    private final Map<String, Deque<Instant>> registros = new ConcurrentHashMap<>();

    public void permitir(String ip) {
        String clave = ip == null ? "desconocida" : ip;
        Instant ahora = Instant.now();
        Deque<Instant> cola = registros.computeIfAbsent(clave, k -> new ArrayDeque<>());
        synchronized (cola) {
            while (!cola.isEmpty() && cola.peekFirst().isBefore(ahora.minus(VENTANA))) {
                cola.pollFirst();
            }
            if (cola.size() >= MAXIMO) {
                throw ApiException.demasiadosIntentos("Hiciste muchos registros seguidos. Espera un rato e inténtalo otra vez");
            }
            cola.addLast(ahora);
        }
        if (registros.size() > 5000) {
            registros.entrySet().removeIf(e -> {
                synchronized (e.getValue()) {
                    return e.getValue().isEmpty() || e.getValue().peekLast().isBefore(ahora.minus(VENTANA));
                }
            });
        }
    }
}
