package com.pidecerca.backend.controller;

import com.pidecerca.backend.dto.CodigoRequest;
import com.pidecerca.backend.dto.CrearPedidoRequest;
import com.pidecerca.backend.dto.MotivoRequest;
import com.pidecerca.backend.dto.AvisoPagoRequest;
import com.pidecerca.backend.dto.ImagenRequest;
import com.pidecerca.backend.entity.CapturaPago;
import com.pidecerca.backend.service.CapturaPagoService;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import com.pidecerca.backend.dto.TiempoRequest;
import com.pidecerca.backend.entity.EstadoPedido;
import com.pidecerca.backend.entity.Pedido;
import com.pidecerca.backend.service.PedidoService;
import com.pidecerca.backend.service.UsuarioActualService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/pedidos")
public class PedidoController {

    private final PedidoService pedidoService;
    private final UsuarioActualService usuarioActualService;
    private final CapturaPagoService capturaPagoService;

    public PedidoController(PedidoService pedidoService, UsuarioActualService usuarioActualService, CapturaPagoService capturaPagoService) {
        this.pedidoService = pedidoService;
        this.usuarioActualService = usuarioActualService;
        this.capturaPagoService = capturaPagoService;
    }

    @GetMapping
    public List<Pedido> listar(@RequestParam(required = false) EstadoPedido estado) {
        return pedidoService.listarTodos(estado);
    }

    @GetMapping("/mios")
    public List<Pedido> listarMios() {
        return pedidoService.listarDelCliente(usuarioActualService.obtener());
    }

    @GetMapping("/negocio")
    public List<Pedido> listarDelNegocio(@RequestParam(defaultValue = "false") boolean activos) {
        return pedidoService.listarDelNegocio(usuarioActualService.obtener(), activos);
    }

    @GetMapping("/{id}")
    public Pedido obtenerPorId(@PathVariable Long id) {
        return pedidoService.obtener(usuarioActualService.obtener(), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Pedido crear(@RequestBody CrearPedidoRequest request) {
        return pedidoService.crear(usuarioActualService.obtener(), request);
    }

    @PostMapping("/{id}/aceptar")
    public Pedido aceptar(@PathVariable Long id, @RequestBody(required = false) TiempoRequest request) {
        return pedidoService.aceptar(
                usuarioActualService.obtener(), id, request == null ? null : request.minutos());
    }

    @PostMapping("/{id}/avisar-pago")
    public Pedido avisarPago(@PathVariable Long id, @RequestBody AvisoPagoRequest request) {
        return pedidoService.avisarPago(usuarioActualService.obtener(), id, request == null ? null : request.referencia());
    }

    @PutMapping("/{id}/captura-pago")
    public void subirCaptura(@PathVariable Long id, @RequestBody ImagenRequest request) {
        capturaPagoService.guardar(usuarioActualService.obtener(), id, request == null ? null : request.datos());
    }

    @GetMapping("/{id}/captura-pago")
    public ResponseEntity<byte[]> verCaptura(@PathVariable Long id) {
        CapturaPago captura = capturaPagoService.obtener(usuarioActualService.obtener(), id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(captura.getTipo()))
                .cacheControl(CacheControl.noStore())
                .body(captura.getDatos());
    }

    @PostMapping("/{id}/confirmar-pago")
    public Pedido confirmarPago(@PathVariable Long id) {
        return pedidoService.confirmarPago(usuarioActualService.obtener(), id);
    }

    @PostMapping("/{id}/pago-no-llego")
    public Pedido pagoNoLlego(@PathVariable Long id) {
        return pedidoService.pagoNoLlego(usuarioActualService.obtener(), id);
    }

    @PostMapping("/{id}/preparar")
    public Pedido iniciarPreparacion(@PathVariable Long id) {
        return pedidoService.iniciarPreparacion(usuarioActualService.obtener(), id);
    }

    @PostMapping("/{id}/listo")
    public Pedido marcarListo(@PathVariable Long id) {
        return pedidoService.marcarListo(usuarioActualService.obtener(), id);
    }

    @PostMapping("/{id}/recogido")
    public Pedido marcarRecogido(@PathVariable Long id, @RequestBody(required = false) CodigoRequest request) {
        return pedidoService.marcarRecogido(usuarioActualService.obtener(), id, request == null ? null : request.codigo());
    }

    @PostMapping("/{id}/rechazar")
    public Pedido rechazar(@PathVariable Long id, @RequestBody(required = false) MotivoRequest request) {
        return pedidoService.rechazar(
                usuarioActualService.obtener(), id, request == null ? null : request.motivo());
    }

    @PostMapping("/{id}/cancelar")
    public Pedido cancelar(@PathVariable Long id) {
        return pedidoService.cancelar(usuarioActualService.obtener(), id);
    }

    @PutMapping("/{id}/tiempo")
    public Pedido actualizarTiempo(@PathVariable Long id, @RequestBody TiempoRequest request) {
        return pedidoService.actualizarTiempo(
                usuarioActualService.obtener(), id, request == null ? null : request.minutos());
    }
}
