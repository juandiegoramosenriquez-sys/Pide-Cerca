package com.pidecerca.backend;

import com.pidecerca.backend.entity.Negocio;
import com.pidecerca.backend.entity.Reclamo;
import com.pidecerca.backend.entity.Usuario;
import com.pidecerca.backend.service.AvisoCorreoService;
import com.pidecerca.backend.service.CorreoService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

class AvisoCorreoTest {

    private CorreoService correo;
    private AvisoCorreoService avisos;
    private Usuario dueno;
    private Negocio negocio;

    @BeforeEach
    void preparar() {
        correo = mock(CorreoService.class);
        avisos = new AvisoCorreoService(correo, "equipo@ejemplo.com", "https://web.ejemplo.com/");

        dueno = new Usuario();
        dueno.setNombre("Rosa");
        dueno.setCorreo("rosa@ejemplo.com");

        negocio = new Negocio();
        negocio.setNombre("Salchi <b>Rosa</b>");
        negocio.setPropietario(dueno);
    }

    @Test
    void alAprobarAvisaAlDuenoSinCodigoDeLaPagina() {
        avisos.puestoAprobado(negocio);

        ArgumentCaptor<String> html = ArgumentCaptor.forClass(String.class);
        verify(correo).enviar(eq("rosa@ejemplo.com"), eq("Rosa"), any(), eq("Tu puesto fue aprobado"), html.capture());
        assertTrue(html.getValue().contains("Salchi &lt;b&gt;Rosa&lt;/b&gt;"));
        assertFalse(html.getValue().contains("<b>Rosa</b>"));
        assertTrue(html.getValue().contains("https://web.ejemplo.com/ingresar"));
    }

    @Test
    void alRechazarIncluyeElMotivo() {
        negocio.setMotivoRechazo("Falta una foto clara");

        avisos.puestoRechazado(negocio);

        ArgumentCaptor<String> html = ArgumentCaptor.forClass(String.class);
        verify(correo).enviar(eq("rosa@ejemplo.com"), eq("Rosa"), any(), eq("Revisamos tu solicitud"), html.capture());
        assertTrue(html.getValue().contains("Falta una foto clara"));
    }

    @Test
    void unaSolicitudNuevaAvisaAlEquipoYPermiteResponderAlDueno() {
        avisos.nuevaSolicitud(negocio);

        verify(correo).enviar(eq("equipo@ejemplo.com"), any(), eq("rosa@ejemplo.com"), any(), any());
    }

    @Test
    void unReclamoLlegaAlEquipoYLaRespuestaAlCliente() {
        Reclamo reclamo = new Reclamo();
        reclamo.setUsuario(dueno);
        reclamo.setTipo("PEDIDO");
        reclamo.setMensaje("No me llegó el pedido");

        avisos.nuevoReclamo(reclamo);
        verify(correo).enviar(eq("equipo@ejemplo.com"), any(), eq("rosa@ejemplo.com"), any(), any());

        reclamo.setRespuesta("Ya lo revisamos");
        avisos.reclamoRespondido(reclamo);
        verify(correo).enviar(eq("rosa@ejemplo.com"), eq("Rosa"), any(), eq("Respondimos tu reclamo"), any());
    }

    @Test
    void sinPropietarioNoEnviaNada() {
        negocio.setPropietario(null);

        avisos.puestoAprobado(negocio);
        avisos.puestoRechazado(negocio);

        verify(correo, never()).enviar(any(), any(), any(), any(), any());
    }
}
