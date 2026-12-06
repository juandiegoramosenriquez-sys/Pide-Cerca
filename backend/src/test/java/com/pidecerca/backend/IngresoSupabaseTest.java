package com.pidecerca.backend;

import com.pidecerca.backend.dto.SupabaseLoginRequest;
import com.pidecerca.backend.entity.Rol;
import com.pidecerca.backend.entity.Usuario;
import com.pidecerca.backend.exception.ApiException;
import com.pidecerca.backend.repository.UsuarioRepository;
import com.pidecerca.backend.service.IngresoSupabaseService;
import com.pidecerca.backend.service.VerificadorSupabase;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class IngresoSupabaseTest {

    private UsuarioRepository usuarios;
    private IngresoSupabaseService servicio;

    @BeforeEach
    void preparar() {
        VerificadorSupabase verificador = mock(VerificadorSupabase.class);
        usuarios = mock(UsuarioRepository.class);
        when(verificador.verificar("token")).thenReturn(new VerificadorSupabase.Persona("Ana@Gmail.com", "Ana López"));
        when(usuarios.findByCorreoIgnoreCase("ana@gmail.com")).thenReturn(Optional.empty());
        when(usuarios.save(any(Usuario.class))).thenAnswer(i -> i.getArgument(0));
        servicio = new IngresoSupabaseService(verificador, usuarios, mock(PasswordEncoder.class));
    }

    @Test
    void creaUnClienteNuevo() {
        Usuario usuario = servicio.ingresar(new SupabaseLoginRequest("token", true));
        assertEquals(Rol.CLIENTE, usuario.getRol());
        assertEquals("Ana", usuario.getNombre());
        assertEquals("López", usuario.getApellido());
    }

    @Test
    void sinAceptarPrivacidadNoCreaLaCuenta() {
        assertThrows(ApiException.class, () -> servicio.ingresar(new SupabaseLoginRequest("token", false)));
        verify(usuarios, never()).save(any());
    }

    @Test
    void noEntraAUnaCuentaQueTieneContrasena() {
        Usuario existente = new Usuario();
        existente.setRol(Rol.ADMIN);
        when(usuarios.findByCorreoIgnoreCase("ana@gmail.com")).thenReturn(Optional.of(existente));
        assertThrows(ApiException.class, () -> servicio.ingresar(new SupabaseLoginRequest("token", true)));
    }

    @Test
    void quienSeCreoConGoogleVuelveAEntrar() {
        Usuario existente = new Usuario();
        existente.setRol(Rol.CLIENTE);
        existente.setProveedor(IngresoSupabaseService.PROVEEDOR);
        when(usuarios.findByCorreoIgnoreCase("ana@gmail.com")).thenReturn(Optional.of(existente));
        assertSame(existente, servicio.ingresar(new SupabaseLoginRequest("token", true)));
    }
}
