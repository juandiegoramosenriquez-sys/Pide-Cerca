package com.pidecerca.backend.service;

import com.pidecerca.backend.dto.SupabaseLoginRequest;
import com.pidecerca.backend.entity.Rol;
import com.pidecerca.backend.entity.Usuario;
import com.pidecerca.backend.exception.ApiException;
import com.pidecerca.backend.repository.UsuarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class IngresoSupabaseService {

    public static final String PROVEEDOR = "SUPABASE";

    private final VerificadorSupabase verificador;
    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    public IngresoSupabaseService(VerificadorSupabase verificador, UsuarioRepository usuarioRepository,
                                  PasswordEncoder passwordEncoder) {
        this.verificador = verificador;
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public Usuario ingresar(SupabaseLoginRequest request) {
        if (request == null || AuthService.texto(request.accessToken()) == null) {
            throw ApiException.solicitudInvalida("Falta la respuesta de Google");
        }

        VerificadorSupabase.Persona persona = verificador.verificar(request.accessToken().trim());
        String correo = AuthService.normalizarCorreo(persona.correo());
        Usuario existente = usuarioRepository.findByCorreoIgnoreCase(correo).orElse(null);

        if (existente != null) {
            if (!PROVEEDOR.equals(existente.getProveedor()) || !Rol.CLIENTE.equals(existente.getRol())) {
                throw ApiException.conflicto("Ese correo ya tiene una cuenta con contraseña. Entra con tu correo");
            }

            if (Boolean.FALSE.equals(existente.getActivo())) {
                throw ApiException.prohibido("Tu cuenta está desactivada. Comunícate con el administrador");
            }

            return existente;
        }

        if (!Boolean.TRUE.equals(request.aceptoPrivacidad())) {
            throw ApiException.solicitudInvalida("Debes aceptar el aviso de privacidad para crear tu cuenta");
        }

        String completo = AuthService.texto(persona.nombre());
        String[] partes = (completo == null ? correo.substring(0, correo.indexOf('@')) : completo).split("\\s+", 2);

        Usuario usuario = new Usuario();
        usuario.setNombre(partes[0]);
        usuario.setApellido(partes.length > 1 ? partes[1] : null);
        usuario.setCorreo(correo);
        usuario.setPassword(passwordEncoder.encode(UUID.randomUUID().toString()));
        usuario.setRol(Rol.CLIENTE);
        usuario.setProveedor(PROVEEDOR);
        usuario.setActivo(true);
        usuario.setFechaRegistro(LocalDateTime.now());
        usuario.setAceptoPrivacidad(true);
        usuario.setFechaPrivacidad(LocalDateTime.now());

        return usuarioRepository.save(usuario);
    }
}
