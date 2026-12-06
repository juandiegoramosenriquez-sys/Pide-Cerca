package com.pidecerca.backend.repository;

import com.pidecerca.backend.entity.CapturaPago;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface CapturaPagoRepository extends JpaRepository<CapturaPago, Long> {

    Optional<CapturaPago> findByPedidoId(Long pedidoId);

    List<CapturaPago> findByFechaBefore(LocalDateTime limite);
}
