package com.pidecerca.backend;

import com.pidecerca.backend.entity.EstadoPedido;
import com.pidecerca.backend.entity.Negocio;
import com.pidecerca.backend.entity.Pedido;
import com.pidecerca.backend.entity.Usuario;
import com.pidecerca.backend.repository.NegocioRepository;
import com.pidecerca.backend.repository.PagoRepository;
import com.pidecerca.backend.repository.PedidoRepository;
import com.pidecerca.backend.repository.ProductoRepository;
import com.pidecerca.backend.repository.ReclamoRepository;
import com.pidecerca.backend.repository.UsuarioRepository;
import com.pidecerca.backend.service.AjustesService;
import com.pidecerca.backend.service.NegocioService;
import com.pidecerca.backend.service.NotificacionService;
import com.pidecerca.backend.service.PedidoService;
import com.pidecerca.backend.service.UsuarioActualService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class AvisoSalidaTest {

    private PedidoRepository pedidos;
    private NotificacionService notificaciones;
    private PedidoService servicio;

    @BeforeEach
    void preparar() {
        pedidos = mock(PedidoRepository.class);
        notificaciones = mock(NotificacionService.class);
        when(pedidos.save(any(Pedido.class))).thenAnswer(i -> i.getArgument(0));
        servicio = new PedidoService(pedidos, mock(PagoRepository.class), mock(ProductoRepository.class),
                mock(NegocioRepository.class), mock(NegocioService.class), notificaciones,
                mock(UsuarioActualService.class), mock(UsuarioRepository.class), mock(AjustesService.class),
                mock(ReclamoRepository.class));
    }

    private Pedido enCocina(int minutosDesdeQueAceptaron) {
        Negocio negocio = new Negocio();
        negocio.setNombre("Doña Rosa");
        Pedido pedido = new Pedido();
        pedido.setUsuario(new Usuario());
        pedido.setNegocio(negocio);
        pedido.setEstado(EstadoPedido.EN_PREPARACION);
        pedido.setTiempoPreparacion(15);
        pedido.setMinutosCaminando(8);
        pedido.setFechaAceptado(LocalDateTime.now().minusMinutes(minutosDesdeQueAceptaron));
        when(pedidos.findByEstadoInAndMinutosCaminandoNotNullAndFechaAvisoSalidaIsNull(any())).thenReturn(List.of(pedido));
        return pedido;
    }

    @Test
    void todaviaNoAvisaSiFaltaMasQueElCamino() {
        Pedido pedido = enCocina(3);
        servicio.avisarSalidas();
        assertNull(pedido.getFechaAvisoSalida());
        verifyNoInteractions(notificaciones);
    }

    @Test
    void avisaCuandoYaTocaSalir() {
        Pedido pedido = enCocina(7);
        servicio.avisarSalidas();
        assertNotNull(pedido.getFechaAvisoSalida());
        verify(notificaciones).crear(any(), eq(pedido), eq("Sal ahora"), any());
    }
}
