package com.pidecerca.backend.service;

import com.pidecerca.backend.entity.SuscripcionPush;
import com.pidecerca.backend.entity.Usuario;
import com.pidecerca.backend.exception.ApiException;
import com.pidecerca.backend.repository.SuscripcionPushRepository;
import jakarta.annotation.PreDestroy;
import nl.martijndwars.webpush.Notification;
import org.apache.http.HttpResponse;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.Security;
import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Service
public class PushService {

    private static final Logger LOG = LoggerFactory.getLogger(PushService.class);

    private final SuscripcionPushRepository repositorio;
    private final ExecutorService hilos = Executors.newFixedThreadPool(2);
    private final String clavePublica;
    private nl.martijndwars.webpush.PushService cliente;

    public PushService(
            SuscripcionPushRepository repositorio,
            @Value("${pidecerca.push.clave-publica:}") String clavePublica,
            @Value("${pidecerca.push.clave-privada:}") String clavePrivada,
            @Value("${pidecerca.push.sujeto:mailto:admin@pidecerca.com}") String sujeto) {

        this.repositorio = repositorio;
        this.clavePublica = clavePublica == null ? "" : clavePublica.trim();

        if (!this.clavePublica.isEmpty() && clavePrivada != null && !clavePrivada.isBlank()) {
            try {
                if (Security.getProvider(BouncyCastleProvider.PROVIDER_NAME) == null) {
                    Security.addProvider(new BouncyCastleProvider());
                }
                this.cliente = new nl.martijndwars.webpush.PushService(this.clavePublica, clavePrivada.trim(), sujeto);
            } catch (Exception e) {
                LOG.warn("Las claves de avisos al celular no son válidas: {}", e.getMessage());
            }
        }
    }

    public boolean activo() {
        return cliente != null;
    }

    public String clavePublica() {
        return activo() ? clavePublica : "";
    }

    @Transactional
    public void suscribir(Usuario usuario, String endpoint, String p256dh, String auth) {
        if (!activo()) {
            throw ApiException.conflicto("Los avisos al celular no están disponibles ahora");
        }
        if (p256dh == null || p256dh.isBlank() || auth == null || auth.isBlank()) {
            throw ApiException.solicitudInvalida("Suscripción incompleta");
        }

        SuscripcionPush suscripcion = repositorio.findByEndpoint(endpoint).orElseGet(SuscripcionPush::new);
        suscripcion.setUsuario(usuario);
        suscripcion.setEndpoint(endpoint);
        suscripcion.setP256dh(p256dh);
        suscripcion.setAuth(auth);
        suscripcion.setFecha(LocalDateTime.now());
        repositorio.save(suscripcion);
    }

    @Transactional
    public void cancelar(Usuario usuario, String endpoint) {
        repositorio.findByEndpoint(endpoint)
                .filter(s -> s.getUsuario() != null && s.getUsuario().getId().equals(usuario.getId()))
                .ifPresent(repositorio::delete);
    }

    public void enviar(Usuario usuario, String titulo, String cuerpo, String ruta) {
        if (!activo() || usuario == null) {
            return;
        }

        Long usuarioId = usuario.getId();
        hilos.submit(() -> enviarA(usuarioId, titulo, cuerpo, ruta));
    }

    private void enviarA(Long usuarioId, String titulo, String cuerpo, String ruta) {
        try {
            List<SuscripcionPush> destinos = repositorio.findByUsuarioId(usuarioId);
            if (destinos.isEmpty()) {
                return;
            }

            byte[] carga = ("{\"titulo\":\"" + escapar(titulo == null ? "PideCerca" : titulo)
                    + "\",\"cuerpo\":\"" + escapar(cuerpo == null ? "" : cuerpo)
                    + "\",\"url\":\"" + escapar(ruta == null ? "/" : ruta) + "\"}").getBytes(StandardCharsets.UTF_8);

            for (SuscripcionPush destino : destinos) {
                try {
                    Notification aviso = new Notification(destino.getEndpoint(), destino.getP256dh(), destino.getAuth(), carga);
                    HttpResponse respuesta = cliente.send(aviso);
                    int estado = respuesta.getStatusLine().getStatusCode();
                    if (estado == 404 || estado == 410) {
                        repositorio.findByEndpoint(destino.getEndpoint()).ifPresent(repositorio::delete);
                    }
                } catch (Exception e) {
                    LOG.debug("No se pudo enviar el aviso al celular: {}", e.getMessage());
                }
            }
        } catch (Exception e) {
            LOG.debug("Falló el envío de avisos al celular: {}", e.getMessage());
        }
    }

    private static String escapar(String texto) {
        StringBuilder salida = new StringBuilder(texto.length() + 8);
        for (char c : texto.toCharArray()) {
            if (c == 34) {
                salida.append((char) 92).append((char) 34);
            } else if (c == 92) {
                salida.append((char) 92).append((char) 92);
            } else if (c == 10) {
                salida.append((char) 92).append('n');
            } else if (c == 13) {
                salida.append((char) 92).append('r');
            } else if (c == 9) {
                salida.append((char) 92).append('t');
            } else if (c < 32) {
                salida.append(' ');
            } else {
                salida.append(c);
            }
        }
        return salida.toString();
    }

    @PreDestroy
    void cerrar() {
        hilos.shutdown();
    }
}
