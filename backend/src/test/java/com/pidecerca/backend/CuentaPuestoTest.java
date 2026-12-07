package com.pidecerca.backend;

import com.pidecerca.backend.dto.CuentaPuestoRequest;
import com.pidecerca.backend.entity.Negocio;
import com.pidecerca.backend.entity.Notificacion;
import com.pidecerca.backend.entity.Pedido;
import com.pidecerca.backend.entity.Rol;
import com.pidecerca.backend.entity.Usuario;
import com.pidecerca.backend.exception.ApiException;
import com.pidecerca.backend.repository.NegocioRepository;
import com.pidecerca.backend.repository.UsuarioRepository;
import com.pidecerca.backend.service.CuentaPuestoService;
import com.pidecerca.backend.service.IngresoSupabaseService;
import com.pidecerca.backend.service.NegocioService;
import com.pidecerca.backend.service.VerificadorSupabase;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CuentaPuestoTest {

    private UsuarioRepository usuarios;
    private NegocioService negocios;
    private CuentaPuestoService servicio;
    private Usuario diego;

    @BeforeEach
    void preparar() {
        VerificadorSupabase verificador = mock(VerificadorSupabase.class);
        PasswordEncoder codificador = mock(PasswordEncoder.class);
        usuarios = mock(UsuarioRepository.class);
        negocios = mock(NegocioService.class);
        servicio = new CuentaPuestoService(verificador, usuarios, mock(NegocioRepository.class), negocios, codificador);
        diego = usuario(7L);
        diego.setNombre("Diego");
        diego.setRol(Rol.CLIENTE);
        diego.setPassword("hash");
        when(verificador.verificar("bueno")).thenReturn(new VerificadorSupabase.Persona("Diego@Gmail.com", null));
        when(codificador.matches("deSiempre", "hash")).thenReturn(true);
    }

    private static Usuario usuario(Long id) {
        Usuario usuario = new Usuario();
        ReflectionTestUtils.setField(usuario, "id", id);
        return usuario;
    }

    private void yaExiste() {
        when(usuarios.findByCorreoIgnoreCase("diego@gmail.com")).thenReturn(Optional.of(diego));
    }

    @Test
    void reconoceAlClienteQueYaTieneCuenta() {
        yaExiste();
        Map<String, Object> cuenta = servicio.consultar("bueno");
        assertEquals(true, cuenta.get("existe"));
        assertEquals("Diego", cuenta.get("nombre"));
    }

    @Test
    void unCorreoNuevoNoExiste() {
        when(usuarios.findByCorreoIgnoreCase("diego@gmail.com")).thenReturn(Optional.empty());
        assertEquals(false, servicio.consultar("bueno").get("existe"));
    }

    @Test
    void sinCodigoNoDiceSiExiste() {
        assertThrows(ApiException.class, () -> servicio.consultar(" "));
    }

    @Test
    void pideLaContrasenaDeSiempre() {
        yaExiste();
        assertThrows(ApiException.class,
                () -> servicio.solicitar(new CuentaPuestoRequest("bueno", "otraClave", new Negocio(), null)));
        verify(negocios, never()).solicitarConCuenta(any(), any(), any());
    }

    @Test
    void registraElPuestoYSigueSiendoClienteHastaSerAprobado() {
        yaExiste();
        servicio.solicitar(new CuentaPuestoRequest("bueno", "deSiempre", new Negocio(), null));
        verify(negocios).solicitarConCuenta(any(), any(), any());
        assertEquals(Rol.CLIENTE, diego.getRol());
    }

    @Test
    void conGoogleNoPideContrasena() {
        yaExiste();
        diego.setProveedor(IngresoSupabaseService.PROVEEDOR);
        servicio.solicitar(new CuentaPuestoRequest("bueno", null, new Negocio(), null));
        verify(negocios).solicitarConCuenta(any(), any(), any());
    }

    @Test
    void elAdministradorNoPuede() {
        yaExiste();
        diego.setRol(Rol.ADMIN);
        assertThrows(ApiException.class, () -> servicio.consultar("bueno"));
    }

    @Test
    void separaLosAvisosDeCompraYDeVenta() {
        Pedido pedido = new Pedido();
        pedido.setUsuario(diego);
        Notificacion compra = new Notificacion();
        compra.setUsuario(diego);
        compra.setPedido(pedido);
        Notificacion venta = new Notificacion();
        venta.setUsuario(usuario(9L));
        venta.setPedido(pedido);
        assertTrue(compra.isCompra());
        assertFalse(venta.isCompra());
    }
}
