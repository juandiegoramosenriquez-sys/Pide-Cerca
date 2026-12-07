package com.pidecerca.backend.dto;

import com.pidecerca.backend.entity.Limites;
import com.pidecerca.backend.entity.Usuario;

import java.time.LocalDateTime;

public class UsuarioResponse {

    private Long id;
    private String nombre;
    private String apellido;
    private String correo;
    private String telefono;
    private String rol;
    private Boolean activo;
    private LocalDateTime fechaRegistro;
    private LocalDateTime proximoCambioPassword;
    private int faltas;
    private Integer maxPedidosActivos;
    private String tipo;

    public UsuarioResponse() {
    }

    public UsuarioResponse(
            Long id,
            String nombre,
            String apellido,
            String correo,
            String telefono,
            String rol,
            Boolean activo,
            LocalDateTime fechaRegistro) {

        this.id = id;
        this.nombre = nombre;
        this.apellido = apellido;
        this.correo = correo;
        this.telefono = telefono;
        this.rol = rol;
        this.activo = activo;
        this.fechaRegistro = fechaRegistro;
    }

    public static UsuarioResponse de(Usuario usuario) {
        UsuarioResponse r = new UsuarioResponse(
                usuario.getId(),
                usuario.getNombre(),
                usuario.getApellido(),
                usuario.getCorreo(),
                usuario.getTelefono(),
                usuario.getRol(),
                usuario.getActivo(),
                usuario.getFechaRegistro()
        );
        r.proximoCambioPassword = Limites.proximoCambio(usuario.getFechaCambioPassword());
        r.faltas = usuario.getFaltas();
        r.maxPedidosActivos = usuario.getMaxPedidosActivos();
        return r;
    }

    public static UsuarioResponse protegido(Usuario usuario) {
        UsuarioResponse r = new UsuarioResponse(
                usuario.getId(),
                usuario.getNombre(),
                usuario.getApellido(),
                Privacidad.ocultarCorreo(usuario.getCorreo()),
                Privacidad.ocultarTelefono(usuario.getTelefono()),
                usuario.getRol(),
                usuario.getActivo(),
                usuario.getFechaRegistro()
        );
        r.faltas = usuario.getFaltas();
        return r;
    }

    public UsuarioResponse conTipo(String tipo) {
        this.tipo = tipo;
        return this;
    }

    public String getTipo() {
        return tipo;
    }

    public int getFaltas() {
        return faltas;
    }

    public Integer getMaxPedidosActivos() {
        return maxPedidosActivos;
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public String getApellido() {
        return apellido;
    }

    public String getCorreo() {
        return correo;
    }

    public String getTelefono() {
        return telefono;
    }

    public String getRol() {
        return rol;
    }

    public Boolean getActivo() {
        return activo;
    }

    public LocalDateTime getProximoCambioPassword() {
        return proximoCambioPassword;
    }

    public LocalDateTime getFechaRegistro() {
        return fechaRegistro;
    }
}
