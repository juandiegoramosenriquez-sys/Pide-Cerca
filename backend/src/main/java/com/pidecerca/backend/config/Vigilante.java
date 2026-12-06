package com.pidecerca.backend.config;

import com.pidecerca.backend.service.CapturaPagoService;
import com.pidecerca.backend.service.NegocioService;
import com.pidecerca.backend.service.PedidoService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class Vigilante {

    private final PedidoService pedidoService;
    private final NegocioService negocioService;
    private final CapturaPagoService capturaPagoService;

    public Vigilante(PedidoService pedidoService, NegocioService negocioService, CapturaPagoService capturaPagoService) {
        this.pedidoService = pedidoService;
        this.negocioService = negocioService;
        this.capturaPagoService = capturaPagoService;
    }

    @Scheduled(fixedDelay = 30000, initialDelay = 30000)
    public void revisar() {
        pedidoService.vencerPendientes();
        pedidoService.vencerNoRecogidos();
        pedidoService.vencerPagos();
        pedidoService.avisarSalidas();
        negocioService.aplicarHorarios();
        negocioService.cerrarSinConexion();
    }

    @Scheduled(cron = "0 0 4 * * *", zone = "America/Lima")
    public void limpiar() {
        capturaPagoService.limpiarAntiguas();
    }
}
