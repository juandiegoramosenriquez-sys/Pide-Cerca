package com.pidecerca.backend.controller;

import com.pidecerca.backend.dto.SuscripcionPushRequest;
import com.pidecerca.backend.service.PushService;
import com.pidecerca.backend.service.UsuarioActualService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/push")
public class PushController {

    private final PushService pushService;
    private final UsuarioActualService usuarioActualService;

    public PushController(PushService pushService, UsuarioActualService usuarioActualService) {
        this.pushService = pushService;
        this.usuarioActualService = usuarioActualService;
    }

    @GetMapping("/clave")
    public Map<String, Object> clave() {
        return Map.of("activo", pushService.activo(), "clave", pushService.clavePublica());
    }

    @PostMapping("/suscribir")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void suscribir(@Valid @RequestBody SuscripcionPushRequest solicitud) {
        pushService.suscribir(usuarioActualService.obtener(), solicitud.endpoint(), solicitud.p256dh(), solicitud.auth());
    }

    @PostMapping("/cancelar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelar(@Valid @RequestBody SuscripcionPushRequest solicitud) {
        pushService.cancelar(usuarioActualService.obtener(), solicitud.endpoint());
    }
}
