package com.pidecerca.backend;

import com.pidecerca.backend.entity.EstadoAprobacion;
import com.pidecerca.backend.entity.Negocio;
import com.pidecerca.backend.entity.Pedido;
import com.pidecerca.backend.entity.Usuario;
import com.pidecerca.backend.exception.ApiException;
import com.pidecerca.backend.repository.CalificacionRepository;
import com.pidecerca.backend.repository.NegocioRepository;
import com.pidecerca.backend.repository.PedidoRepository;
import com.pidecerca.backend.repository.ProductoRepository;
import com.pidecerca.backend.repository.UsuarioRepository;
import com.pidecerca.backend.service.AuthService;
import com.pidecerca.backend.service.AvisoCorreoService;
import com.pidecerca.backend.service.AvisoFavoritoService;
import com.pidecerca.backend.service.NegocioService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class CierreConPedidosTest {

    private PedidoRepository pedidos;
    private NegocioService servicio;
    private Negocio negocio;
    private final Usuario duena = new Usuario();

    @BeforeEach
    void preparar() {
        NegocioRepository negocios = mock(NegocioRepository.class);
        pedidos = mock(PedidoRepository.class);
        CalificacionRepository calificaciones = mock(CalificacionRepository.class);
        servicio = new NegocioService(negocios, mock(UsuarioRepository.class), pedidos,
                mock(ProductoRepository.class), mock(AuthService.class), calificaciones,
                mock(AvisoFavoritoService.class), mock(AvisoCorreoService.class));

        negocio = new Negocio();
        negocio.setActivo(true);
        negocio.setAbierto(true);
        negocio.setEstadoAprobacion(EstadoAprobacion.APROBADO);

        when(negocios.findFirstByPropietarioId(any())).thenReturn(Optional.of(negocio));
        when(negocios.save(any(Negocio.class))).thenAnswer(i -> i.getArgument(0));
        when(calificaciones.resumenPorNegocio()).thenReturn(List.of());
    }

    @Test
    void noSePuedeCerrarConPedidosEnCurso() {
        when(pedidos.countByNegocioIdAndEstadoIn(any(), any())).thenReturn(1L);
        assertThrows(ApiException.class, () -> servicio.cambiarAbierto(duena, false));
        assertTrue(negocio.getAbierto());
    }

    @Test
    void sinPedidosSiSeCierra() {
        servicio.cambiarAbierto(duena, false);
        assertFalse(negocio.getAbierto());
    }

    @Test
    void elPuestoSabeQueDebePedirElCodigoSinVerlo() {
        Pedido pedido = new Pedido();
        assertFalse(pedido.isPideCodigo());
        pedido.setCodigo("1234");
        assertTrue(pedido.isPideCodigo());
    }
}
