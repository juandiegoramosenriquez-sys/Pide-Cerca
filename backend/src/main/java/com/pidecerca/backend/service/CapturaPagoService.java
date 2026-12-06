package com.pidecerca.backend.service;

import com.pidecerca.backend.entity.CapturaPago;
import com.pidecerca.backend.entity.EstadoPedido;
import com.pidecerca.backend.entity.Pedido;
import com.pidecerca.backend.entity.Usuario;
import com.pidecerca.backend.exception.ApiException;
import com.pidecerca.backend.repository.CapturaPagoRepository;
import com.pidecerca.backend.repository.PedidoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Base64;

@Service
public class CapturaPagoService {

    private static final int TAMANO_MAXIMO = 400 * 1024;
    private static final int DIAS_GUARDADA = 30;

    private final CapturaPagoRepository capturaPagoRepository;
    private final PedidoRepository pedidoRepository;
    private final PedidoService pedidoService;

    public CapturaPagoService(CapturaPagoRepository capturaPagoRepository, PedidoRepository pedidoRepository, PedidoService pedidoService) {
        this.capturaPagoRepository = capturaPagoRepository;
        this.pedidoRepository = pedidoRepository;
        this.pedidoService = pedidoService;
    }

    @Transactional
    public void guardar(Usuario cliente, Long pedidoId, String datos) {

        Pedido pedido = pedidoService.obtener(cliente, pedidoId);

        if (pedido.getUsuario() == null || !pedido.getUsuario().getId().equals(cliente.getId())) {
            throw ApiException.prohibido("Solo quien hizo el pedido puede subir la captura");
        }

        if (pedido.getEstado() != EstadoPedido.ESPERANDO_PAGO) {
            throw ApiException.conflicto("Ya no puedes subir la captura de este pedido");
        }

        if (datos == null || !datos.startsWith("data:image/jpeg;base64,")) {
            throw ApiException.solicitudInvalida("La captura no es válida");
        }

        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(datos.substring(datos.indexOf(',') + 1));
        } catch (IllegalArgumentException e) {
            throw ApiException.solicitudInvalida("La captura no es válida");
        }

        if (bytes.length == 0 || bytes.length > TAMANO_MAXIMO) {
            throw ApiException.solicitudInvalida("La captura es muy pesada. Prueba con otra");
        }

        CapturaPago captura = capturaPagoRepository.findByPedidoId(pedidoId).orElseGet(CapturaPago::new);
        captura.setPedidoId(pedidoId);
        captura.setTipo("image/jpeg");
        captura.setDatos(bytes);
        captura.setFecha(LocalDateTime.now());
        capturaPagoRepository.save(captura);

        pedido.setTieneCaptura(true);
        pedidoRepository.save(pedido);
    }

    public CapturaPago obtener(Usuario usuario, Long pedidoId) {

        pedidoService.obtener(usuario, pedidoId);

        return capturaPagoRepository.findByPedidoId(pedidoId)
                .orElseThrow(() -> ApiException.noEncontrado("Este pedido no tiene captura"));
    }

    @Transactional
    public void limpiarAntiguas() {

        for (CapturaPago captura : capturaPagoRepository.findByFechaBefore(LocalDateTime.now().minusDays(DIAS_GUARDADA))) {
            pedidoRepository.findById(captura.getPedidoId()).ifPresent(p -> {
                p.setTieneCaptura(false);
                pedidoRepository.save(p);
            });
            capturaPagoRepository.delete(captura);
        }
    }
}
