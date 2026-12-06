package com.pidecerca.backend.service;

import com.pidecerca.backend.dto.RestablecerRequest;
import com.pidecerca.backend.entity.Rol;
import com.pidecerca.backend.entity.Usuario;
import com.pidecerca.backend.exception.ApiException;
import com.pidecerca.backend.repository.UsuarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class RestablecerService {

    private final VerificadorSupabase verificador;
    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    public RestablecerService(VerificadorSupabase verificador, UsuarioRepository usuarioRepository,
                              PasswordEncoder passwordEncoder) {
        this.verificador = verificador;
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public void restablecer(RestablecerRequest request) {
        if (request == null || AuthService.texto(request.accessToken()) == null) {
            throw ApiException.solicitudInvalida("Falta confirmar tu correo con el código");
        }

        if (request.nuevaPassword() == null || request.nuevaPassword().length() < 6) {
            throw ApiException.solicitudInvalida("La contraseña debe tener al menos 6 caracteres");
        }

        VerificadorSupabase.Persona persona = verificador.verificar(request.accessToken().trim());
        String correo = AuthService.normalizarCorreo(persona.correo());

        Usuario usuario = usuarioRepository.findByCorreoIgnoreCase(correo)
                .orElseThrow(() -> ApiException.noEncontrado("No hay una cuenta con ese correo"));

        if (Rol.ADMIN.equals(usuario.getRol())) {
            throw ApiException.prohibido("Esta cuenta no se puede recuperar por aquí");
        }

        if (IngresoSupabaseService.PROVEEDOR.equals(usuario.getProveedor())) {
            throw ApiException.conflicto("Esta cuenta entra con Google. Usa el botón Continuar con Google");
        }

        usuario.setPassword(passwordEncoder.encode(request.nuevaPassword()));
        usuario.setFechaCambioPassword(LocalDateTime.now());
        usuario.setSesionesDesde(LocalDateTime.now().withNano(0));
        usuarioRepository.save(usuario);
    }
}
