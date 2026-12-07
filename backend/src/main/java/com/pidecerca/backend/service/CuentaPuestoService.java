package com.pidecerca.backend.service;

import com.pidecerca.backend.dto.CuentaPuestoRequest;
import com.pidecerca.backend.entity.EstadoAprobacion;
import com.pidecerca.backend.entity.Negocio;
import com.pidecerca.backend.entity.Rol;
import com.pidecerca.backend.entity.Usuario;
import com.pidecerca.backend.exception.ApiException;
import com.pidecerca.backend.repository.NegocioRepository;
import com.pidecerca.backend.repository.UsuarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class CuentaPuestoService {

    private final VerificadorSupabase verificador;
    private final UsuarioRepository usuarioRepository;
    private final NegocioRepository negocioRepository;
    private final NegocioService negocioService;
    private final PasswordEncoder passwordEncoder;

    public CuentaPuestoService(VerificadorSupabase verificador, UsuarioRepository usuarioRepository,
                               NegocioRepository negocioRepository, NegocioService negocioService,
                               PasswordEncoder passwordEncoder) {
        this.verificador = verificador;
        this.usuarioRepository = usuarioRepository;
        this.negocioRepository = negocioRepository;
        this.negocioService = negocioService;
        this.passwordEncoder = passwordEncoder;
    }

    public Map<String, Object> consultar(String codigoToken) {
        VerificadorSupabase.Persona persona = persona(codigoToken);
        String correo = AuthService.normalizarCorreo(persona.correo());
        Usuario usuario = usuarioRepository.findByCorreoIgnoreCase(correo).orElse(null);

        Map<String, Object> cuenta = new LinkedHashMap<>();
        cuenta.put("correo", correo);
        cuenta.put("existe", usuario != null);

        if (usuario == null) {
            cuenta.put("nombre", persona.nombre());
            return cuenta;
        }

        exigirPermitida(usuario);
        cuenta.put("nombre", usuario.getNombre());
        cuenta.put("conGoogle", IngresoSupabaseService.PROVEEDOR.equals(usuario.getProveedor()));
        cuenta.put("tienePuesto", negocioRepository.findFirstByPropietarioId(usuario.getId())
                .filter(n -> n.getEstadoAprobacion() != EstadoAprobacion.RECHAZADO)
                .isPresent());
        return cuenta;
    }

    public Usuario solicitar(CuentaPuestoRequest request) {
        if (request == null) {
            throw ApiException.solicitudInvalida("Faltan los datos de tu puesto");
        }

        String correo = AuthService.normalizarCorreo(persona(request.codigoToken()).correo());
        Usuario usuario = usuarioRepository.findByCorreoIgnoreCase(correo)
                .orElseThrow(() -> ApiException.noEncontrado("No hay una cuenta con ese correo"));
        exigirPermitida(usuario);

        if (!IngresoSupabaseService.PROVEEDOR.equals(usuario.getProveedor())
                && (request.password() == null || !passwordEncoder.matches(request.password(), usuario.getPassword()))) {
            throw ApiException.prohibido("Contraseña incorrecta. Es la misma con la que compras");
        }

        Negocio negocio = request.negocio();
        negocioService.solicitarConCuenta(usuario, negocio, request.cobros());
        return usuario;
    }

    public Map<String, Object> estadoDe(Usuario usuario) {
        Map<String, Object> estado = new LinkedHashMap<>();
        negocioRepository.findFirstByPropietarioId(usuario.getId()).ifPresent(negocio -> {
            estado.put("estado", negocio.getEstadoAprobacion());
            estado.put("nombre", negocio.getNombre());
            estado.put("motivo", negocio.getMotivoRechazo());
        });
        return estado;
    }

    private VerificadorSupabase.Persona persona(String codigoToken) {
        if (AuthService.texto(codigoToken) == null) {
            throw ApiException.solicitudInvalida("Confirma tu correo con el código que te enviamos");
        }
        return verificador.verificar(codigoToken.trim());
    }

    private void exigirPermitida(Usuario usuario) {
        if (Rol.ADMIN.equals(usuario.getRol())) {
            throw ApiException.prohibido("Ese correo no puede registrar un puesto. Usa otro");
        }
        if (Boolean.FALSE.equals(usuario.getActivo())) {
            throw ApiException.prohibido("Tu cuenta está desactivada. Comunícate con el administrador");
        }
    }
}
