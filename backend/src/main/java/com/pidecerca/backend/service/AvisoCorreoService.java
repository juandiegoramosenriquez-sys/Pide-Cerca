package com.pidecerca.backend.service;

import com.pidecerca.backend.entity.Negocio;
import com.pidecerca.backend.entity.Reclamo;
import com.pidecerca.backend.entity.Usuario;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class AvisoCorreoService {

    private final CorreoService correo;
    private final String admin;
    private final String web;

    public AvisoCorreoService(
            CorreoService correo,
            @Value("${pidecerca.correo.admin:pidecerca.web@gmail.com}") String admin,
            @Value("${pidecerca.web.url:https://pidecerca.vercel.app}") String web) {
        this.correo = correo;
        this.admin = admin.trim();
        this.web = web.trim().replaceAll("/+$", "");
    }

    static String esc(String texto) {
        if (texto == null) {
            return "";
        }
        return texto.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }

    private static String nombreDe(Usuario usuario) {
        if (usuario == null || usuario.getNombre() == null || usuario.getNombre().isBlank()) {
            return "";
        }
        return usuario.getNombre().trim();
    }

    private String plantilla(String titulo, String cuerpo, String enlaceTexto, String enlace) {
        String boton = enlace == null ? "" :
                "<p style=\"margin:24px 0 0\"><a href=\"" + esc(enlace) + "\" style=\"background:#3B485A;color:#ffffff;"
                        + "text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:600;display:inline-block\">"
                        + esc(enlaceTexto) + "</a></p>";

        return "<div style=\"background:#F6F9FC;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#1D2733\">"
                + "<div style=\"max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #E9EEF4;border-radius:14px;padding:28px\">"
                + "<div style=\"font-size:20px;font-weight:700;margin-bottom:18px\">Pide<span style=\"color:#66727F\">Cerca</span></div>"
                + "<h1 style=\"font-size:20px;margin:0 0 12px\">" + esc(titulo) + "</h1>"
                + "<div style=\"font-size:15px;line-height:1.6;color:#4B596B\">" + cuerpo + "</div>"
                + boton
                + "</div>"
                + "<p style=\"text-align:center;font-size:12px;color:#66727F;margin:16px 0 0\">PideCerca · pidecerca.web@gmail.com</p>"
                + "</div>";
    }

    public void puestoAprobado(Negocio negocio) {
        Usuario dueno = negocio.getPropietario();
        if (dueno == null) {
            return;
        }
        String saludo = nombreDe(dueno).isEmpty() ? "Hola" : "Hola " + esc(nombreDe(dueno));
        correo.enviar(dueno.getCorreo(), nombreDe(dueno), null, "Tu puesto fue aprobado",
                plantilla("Tu puesto ya está aprobado",
                        "<p>" + saludo + ", aprobamos <b>" + esc(negocio.getNombre()) + "</b>. Ya puedes entrar, "
                                + "armar tu menú y abrir tu puesto para recibir pedidos.</p>",
                        "Entrar a mi puesto", web + "/ingresar"));
    }

    public void puestoRechazado(Negocio negocio) {
        Usuario dueno = negocio.getPropietario();
        if (dueno == null) {
            return;
        }
        String saludo = nombreDe(dueno).isEmpty() ? "Hola" : "Hola " + esc(nombreDe(dueno));
        correo.enviar(dueno.getCorreo(), nombreDe(dueno), null, "Revisamos tu solicitud",
                plantilla("No pudimos aprobar tu puesto",
                        "<p>" + saludo + ", revisamos la solicitud de <b>" + esc(negocio.getNombre()) + "</b> y por ahora no la aprobamos.</p>"
                                + "<p><b>Motivo:</b> " + esc(negocio.getMotivoRechazo()) + "</p>"
                                + "<p>Puedes corregir los datos y enviar tu solicitud otra vez desde tu cuenta. "
                                + "Si tienes dudas, responde a este correo.</p>",
                        "Entrar a mi cuenta", web + "/ingresar"));
    }

    public void nuevaSolicitud(Negocio negocio) {
        Usuario dueno = negocio.getPropietario();
        String quien = dueno == null ? "" : (nombreDe(dueno) + " (" + esc(dueno.getCorreo()) + ")");
        correo.enviar(admin, "PideCerca", dueno == null ? null : dueno.getCorreo(),
                "Nuevo puesto por revisar: " + negocio.getNombre(),
                plantilla("Hay un puesto esperando aprobación",
                        "<p><b>" + esc(negocio.getNombre()) + "</b>" + (negocio.getTipoComida() == null ? "" : " · " + esc(negocio.getTipoComida())) + "</p>"
                                + "<p>Dueño: " + quien + "</p>"
                                + (negocio.getDireccion() == null ? "" : "<p>Dirección: " + esc(negocio.getDireccion()) + "</p>"),
                        "Revisar solicitud", web + "/admin/puestos"));
    }

    public void nuevoReclamo(Reclamo reclamo) {
        Usuario autor = reclamo.getUsuario();
        correo.enviar(admin, "PideCerca", autor == null ? null : autor.getCorreo(),
                "Nueva consulta o reclamo (" + esc(reclamo.getTipo()) + ")",
                plantilla("Nueva consulta o reclamo",
                        "<p><b>Tipo:</b> " + esc(reclamo.getTipo()) + "</p>"
                                + "<p><b>De:</b> " + (autor == null ? "" : esc(nombreDe(autor)) + " (" + esc(autor.getCorreo()) + ")") + "</p>"
                                + (reclamo.getPedidoId() == null ? "" : "<p><b>Pedido:</b> #" + reclamo.getPedidoId() + "</p>")
                                + "<p style=\"background:#F6F9FC;border-radius:10px;padding:12px\">" + esc(reclamo.getMensaje()) + "</p>"
                                + "<p>Puedes responder a este correo para escribirle directamente.</p>",
                        "Verlo en el panel", web + "/admin/control"));
    }

    public void reclamoRespondido(Reclamo reclamo) {
        Usuario autor = reclamo.getUsuario();
        if (autor == null) {
            return;
        }
        String respuesta = reclamo.getRespuesta() == null ? "Tu reclamo fue marcado como resuelto." : esc(reclamo.getRespuesta());
        correo.enviar(autor.getCorreo(), nombreDe(autor), null, "Respondimos tu reclamo",
                plantilla("Respondimos tu reclamo",
                        "<p><b>Tu mensaje:</b></p><p style=\"background:#F6F9FC;border-radius:10px;padding:12px\">" + esc(reclamo.getMensaje()) + "</p>"
                                + "<p><b>Nuestra respuesta:</b></p><p style=\"background:#F6F9FC;border-radius:10px;padding:12px\">" + respuesta + "</p>",
                        "Abrir PideCerca", web));
    }
}
