package com.pidecerca.backend;

import com.pidecerca.backend.dto.RestablecerRequest;
import com.pidecerca.backend.entity.Rol;
import com.pidecerca.backend.entity.Usuario;
import com.pidecerca.backend.exception.ApiException;
import com.pidecerca.backend.repository.UsuarioRepository;
import com.pidecerca.backend.service.ConfirmadorCorreo;
import com.pidecerca.backend.service.IngresoSupabaseService;
import com.pidecerca.backend.service.RestablecerService;
import com.pidecerca.backend.service.VerificadorSupabase;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CorreoConfirmadoTest {

    private VerificadorSupabase verificador;
    private UsuarioRepository usuarios;
    private PasswordEncoder codificador;

    @BeforeEach
    void preparar() {
        verificador = mock(VerificadorSupabase.class);
        usuarios = mock(UsuarioRepository.class);
        codificador = mock(PasswordEncoder.class);
        when(verificador.verificar("bueno")).thenReturn(new VerificadorSupabase.Persona("Ana@Gmail.com", null));
        when(codificador.encode("nueva123")).thenReturn("hash");
        when(usuarios.save(any(Usuario.class))).thenAnswer(i -> i.getArgument(0));
    }

    @Test
    void aceptaElCodigoDelMismoCorreo() {
        assertDoesNotThrow(() -> new ConfirmadorCorreo(verificador, true).exigir("ana@gmail.com", "bueno"));
    }

    @Test
    void rechazaSinCodigo() {
        assertThrows(ApiException.class, () -> new ConfirmadorCorreo(verificador, true).exigir("ana@gmail.com", null));
    }

    @Test
    void rechazaElCodigoDeOtroCorreo() {
        assertThrows(ApiException.class, () -> new ConfirmadorCorreo(verificador, true).exigir("otra@gmail.com", "bueno"));
    }

    @Test
    void sinExigirNoPideNada() {
        assertDoesNotThrow(() -> new ConfirmadorCorreo(verificador, false).exigir("ana@gmail.com", null));
    }

    @Test
    void cambiaLaContrasenaYCierraSesiones() {
        Usuario ana = new Usuario();
        ana.setRol(Rol.CLIENTE);
        when(usuarios.findByCorreoIgnoreCase("ana@gmail.com")).thenReturn(Optional.of(ana));
        new RestablecerService(verificador, usuarios, codificador).restablecer(new RestablecerRequest("bueno", "nueva123"));
        assertEquals("hash", ana.getPassword());
        assertNotNull(ana.getSesionesDesde());
    }

    @Test
    void noRestableceAlAdministrador() {
        Usuario admin = new Usuario();
        admin.setRol(Rol.ADMIN);
        when(usuarios.findByCorreoIgnoreCase("ana@gmail.com")).thenReturn(Optional.of(admin));
        assertThrows(ApiException.class,
                () -> new RestablecerService(verificador, usuarios, codificador).restablecer(new RestablecerRequest("bueno", "nueva123")));
        verify(usuarios, never()).save(any());
    }

    @Test
    void noRestableceUnaCuentaDeGoogle() {
        Usuario google = new Usuario();
        google.setRol(Rol.CLIENTE);
        google.setProveedor(IngresoSupabaseService.PROVEEDOR);
        when(usuarios.findByCorreoIgnoreCase("ana@gmail.com")).thenReturn(Optional.of(google));
        assertThrows(ApiException.class,
                () -> new RestablecerService(verificador, usuarios, codificador).restablecer(new RestablecerRequest("bueno", "nueva123")));
    }

    @Test
    void exigeContrasenaDeSeisCaracteres() {
        assertThrows(ApiException.class,
                () -> new RestablecerService(verificador, usuarios, codificador).restablecer(new RestablecerRequest("bueno", "123")));
    }
}
