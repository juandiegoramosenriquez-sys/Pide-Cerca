package com.pidecerca.backend.dto;

import java.util.List;

public record CrearPedidoRequest(
        Long negocioId,
        String notas,
        String metodoPago,
        Double latitud,
        Double longitud,
        List<ItemPedidoRequest> items,
        Integer minutosCaminando) {

    public CrearPedidoRequest(Long negocioId, String notas, String metodoPago, Double latitud, Double longitud,
                              List<ItemPedidoRequest> items) {
        this(negocioId, notas, metodoPago, latitud, longitud, items, null);
    }
}
