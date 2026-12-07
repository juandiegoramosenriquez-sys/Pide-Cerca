package com.pidecerca.backend.controller;

import jakarta.servlet.http.HttpServletRequest;

import com.pidecerca.backend.dto.LoginRequest;
import com.pidecerca.backend.dto.LoginResponse;
import com.pidecerca.backend.dto.RegistroNegocioRequest;
import com.pidecerca.backend.dto.RegistroRequest;
import com.pidecerca.backend.dto.UsuarioResponse;
import com.pidecerca.backend.entity.Usuario;
import com.pidecerca.backend.entity.Negocio;
import com.pidecerca.backend.dto.SupabaseLoginRequest;
import com.pidecerca.backend.dto.RestablecerRequest;
import com.pidecerca.backend.dto.CuentaPuestoRequest;
import com.pidecerca.backend.service.CuentaPuestoService;
import com.pidecerca.backend.repository.UsuarioRepository;
import com.pidecerca.backend.service.AuthService;
import com.pidecerca.backend.service.ConfirmadorCorreo;
import com.pidecerca.backend.service.RestablecerService;
import com.pidecerca.backend.service.IngresoSupabaseService;
import com.pidecerca.backend.service.JwtService;
import com.pidecerca.backend.service.LimiteRegistro;
import com.pidecerca.backend.service.NegocioService;
import com.pidecerca.backend.service.UsuarioActualService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class AuthController {

    private final AuthService authService;
    private final IngresoSupabaseService ingresoSupabaseService;
    private final JwtService jwtService;
    private final UsuarioActualService usuarioActualService;
    private final NegocioService negocioService;
    private final LimiteRegistro limiteRegistro;
    private final ConfirmadorCorreo confirmadorCorreo;
    private final RestablecerService restablecerService;
    private final CuentaPuestoService cuentaPuestoService;
    private final UsuarioRepository usuarioRepository;

    public AuthController(
            AuthService authService,
            UsuarioActualService usuarioActualService,
            NegocioService negocioService,
            IngresoSupabaseService ingresoSupabaseService,
            JwtService jwtService,
            LimiteRegistro limiteRegistro,
            ConfirmadorCorreo confirmadorCorreo,
            RestablecerService restablecerService,
            CuentaPuestoService cuentaPuestoService,
            UsuarioRepository usuarioRepository) {
        this.cuentaPuestoService = cuentaPuestoService;
        this.usuarioRepository = usuarioRepository;
        this.confirmadorCorreo = confirmadorCorreo;
        this.restablecerService = restablecerService;
        this.limiteRegistro = limiteRegistro;
        this.ingresoSupabaseService = ingresoSupabaseService;
        this.jwtService = jwtService;

        this.authService = authService;
        this.usuarioActualService = usuarioActualService;
        this.negocioService = negocioService;
    }

    @GetMapping("/salud")
    public Map<String, String> salud() {
        return Map.of("estado", "ok", "servicio", "PideCerca API");
    }

    @PostMapping("/auth/registro")
    @ResponseStatus(HttpStatus.CREATED)
    public LoginResponse registrar(@RequestBody RegistroRequest request, HttpServletRequest http) {

        limiteRegistro.permitir(http.getRemoteAddr());
        confirmadorCorreo.exigir(request == null ? null : request.correo(), request == null ? null : request.codigoToken());

        Usuario usuario = authService.registrar(request);
        String token = authService.login(usuario.getCorreo(), request.password());

        return new LoginResponse(token, UsuarioResponse.de(usuario));
    }

    @PostMapping("/auth/registro-negocio")
    @ResponseStatus(HttpStatus.CREATED)
    public LoginResponse registrarNegocio(@RequestBody RegistroNegocioRequest request, HttpServletRequest http) {

        limiteRegistro.permitir(http.getRemoteAddr());
        RegistroRequest dueno = request == null ? null : request.propietario();
        confirmadorCorreo.exigir(dueno == null ? null : dueno.correo(), dueno == null ? null : dueno.codigoToken());

        boolean conGoogle = dueno != null && (dueno.password() == null || dueno.password().isBlank())
                && dueno.codigoToken() != null && !dueno.codigoToken().isBlank();

        if (conGoogle) {
            confirmadorCorreo.confirmar(dueno.correo(), dueno.codigoToken());
            request = new RegistroNegocioRequest(dueno.conPassword(UUID.randomUUID().toString()),
                    request.negocio(), request.cobros());
        }

        Negocio negocio = negocioService.registrarSolicitud(request);
        Usuario usuario = negocio.getPropietario();

        if (conGoogle) {
            usuario.setProveedor(IngresoSupabaseService.PROVEEDOR);
            usuario = usuarioRepository.save(usuario);
        }

        String token = jwtService.generarToken(usuario.getCorreo(), usuario.getRol());

        return new LoginResponse(token, UsuarioResponse.de(usuario));
    }

    @PostMapping("/auth/puesto/cuenta")
    public Map<String, Object> cuentaParaPuesto(@RequestBody CuentaPuestoRequest request) {
        return cuentaPuestoService.consultar(request == null ? null : request.codigoToken());
    }

    @PostMapping("/auth/puesto/existente")
    @ResponseStatus(HttpStatus.CREATED)
    public LoginResponse puestoConCuenta(@RequestBody CuentaPuestoRequest request, HttpServletRequest http) {
        limiteRegistro.permitir(http.getRemoteAddr());
        Usuario usuario = cuentaPuestoService.solicitar(request);
        String token = jwtService.generarToken(usuario.getCorreo(), usuario.getRol());
        return new LoginResponse(token, UsuarioResponse.de(usuario));
    }

    @PostMapping("/auth/login")
    public LoginResponse login(@RequestBody LoginRequest request, HttpServletRequest http) {

        String token = authService.login(
                request.getCorreo(),
                request.getPassword(),
                http.getRemoteAddr()
        );

        Usuario usuario = authService.obtenerUsuario(request.getCorreo());

        return new LoginResponse(token, UsuarioResponse.de(usuario));
    }

    @PostMapping("/auth/supabase")
    public LoginResponse ingresarConSupabase(@RequestBody SupabaseLoginRequest request) {
        Usuario usuario = ingresoSupabaseService.ingresar(request);
        String token = jwtService.generarToken(usuario.getCorreo(), usuario.getRol());
        return new LoginResponse(token, UsuarioResponse.de(usuario));
    }

    @PostMapping("/auth/restablecer")
    public Map<String, String> restablecer(@RequestBody RestablecerRequest request, HttpServletRequest http) {
        limiteRegistro.permitir(http.getRemoteAddr());
        restablecerService.restablecer(request);
        return Map.of("estado", "ok");
    }

    @GetMapping("/auth/me")
    public UsuarioResponse yo() {
        return UsuarioResponse.de(usuarioActualService.obtener());
    }
}
