package com.pidecerca.backend.service;

import com.pidecerca.backend.entity.Favorito;
import com.pidecerca.backend.entity.Limites;
import com.pidecerca.backend.entity.Negocio;
import com.pidecerca.backend.entity.Usuario;
import com.pidecerca.backend.repository.FavoritoRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class AvisoFavoritoService {

    private final FavoritoRepository favoritoRepository;
    private final NotificacionService notificacionService;

    public AvisoFavoritoService(FavoritoRepository favoritoRepository, NotificacionService notificacionService) {
        this.favoritoRepository = favoritoRepository;
        this.notificacionService = notificacionService;
    }

    public void avisarApertura(Negocio negocio) {
        if (!Boolean.TRUE.equals(negocio.getActivo()) || !negocio.estaAprobado()) {
            return;
        }

        LocalDateTime ahora = LocalDateTime.now();
        LocalDateTime ultimo = negocio.getUltimaAlertaFavoritos();

        if (ultimo != null && ultimo.isAfter(ahora.minusHours(Limites.HORAS_ENTRE_AVISOS_FAVORITO))) {
            return;
        }

        for (Favorito favorito : favoritoRepository.findByNegocioId(negocio.getId())) {
            Usuario cliente = favorito.getUsuario();

            if (Boolean.FALSE.equals(cliente.getActivo())) {
                continue;
            }

            notificacionService.crearDePuesto(cliente, negocio.getId(),
                    negocio.getNombre() + " ya abrió",
                    "Tu puesto favorito está atendiendo. Ya puedes hacer tu pedido");
            negocio.setUltimaAlertaFavoritos(ahora);
        }
    }
}
