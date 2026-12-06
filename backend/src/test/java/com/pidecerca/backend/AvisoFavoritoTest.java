package com.pidecerca.backend;

import com.pidecerca.backend.entity.EstadoAprobacion;
import com.pidecerca.backend.entity.Favorito;
import com.pidecerca.backend.entity.Negocio;
import com.pidecerca.backend.entity.Usuario;
import com.pidecerca.backend.repository.FavoritoRepository;
import com.pidecerca.backend.service.AvisoFavoritoService;
import com.pidecerca.backend.service.NotificacionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class AvisoFavoritoTest {

    private NotificacionService notificaciones;
    private AvisoFavoritoService servicio;
    private Negocio negocio;

    @BeforeEach
    void preparar() {
        FavoritoRepository favoritos = mock(FavoritoRepository.class);
        notificaciones = mock(NotificacionService.class);
        servicio = new AvisoFavoritoService(favoritos, notificaciones);

        negocio = new Negocio();
        negocio.setNombre("Doña Rosa");
        negocio.setActivo(true);
        negocio.setEstadoAprobacion(EstadoAprobacion.APROBADO);

        when(favoritos.findByNegocioId(any())).thenReturn(List.of(favorito(true), favorito(true), favorito(false)));
    }

    private static Favorito favorito(boolean activo) {
        Usuario usuario = new Usuario();
        usuario.setActivo(activo);
        Favorito favorito = new Favorito();
        favorito.setUsuario(usuario);
        return favorito;
    }

    private void seAvisaron(int cuantos) {
        verify(notificaciones, times(cuantos)).crearDePuesto(any(), any(), anyString(), anyString());
    }

    @Test
    void avisaSoloALosClientesActivosQueLoTienenDeFavorito() {
        servicio.avisarApertura(negocio);
        seAvisaron(2);
    }

    @Test
    void noRepiteElAvisoSiAbreOtraVezPronto() {
        servicio.avisarApertura(negocio);
        servicio.avisarApertura(negocio);
        seAvisaron(2);
    }

    @Test
    void vuelveAAvisarPasadasLasHoras() {
        negocio.setUltimaAlertaFavoritos(LocalDateTime.now().minusHours(5));
        servicio.avisarApertura(negocio);
        seAvisaron(2);
    }

    @Test
    void unPuestoSinAprobarNoAvisa() {
        negocio.setEstadoAprobacion(EstadoAprobacion.PENDIENTE);
        servicio.avisarApertura(negocio);
        verifyNoInteractions(notificaciones);
    }
}
