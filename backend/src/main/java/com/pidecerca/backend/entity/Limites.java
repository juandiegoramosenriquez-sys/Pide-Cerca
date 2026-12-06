package com.pidecerca.backend.entity;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

public final class Limites {

    public static final int DIAS_ENTRE_CAMBIOS = 15;

    public static final int MINUTOS_PARA_ACEPTAR = 5;

    public static final int MINUTOS_SIN_CONEXION = 10;

    public static final int PEDIDOS_SIN_RESPUESTA = 2;
    public static final int MAXIMO_LARGO_NOTA = 200;
    public static final int MARGEN_AVISO_SALIDA = 1;
    public static final int MAXIMO_MINUTOS_CAMINANDO = 120;
    public static final int METROS_CAMINANDO_POR_MINUTO = 75;
    public static final double RODEO_POR_CALLES = 1.3;
    public static final int HORAS_ENTRE_AVISOS_FAVORITO = 4;

    public static final String MOTIVO_SIN_RESPUESTA = "El puesto no respondió a tiempo";

    public static final String MOTIVO_PAGO_NO_CONFIRMADO = "Pago no confirmado";

    private static final DateTimeFormatter FORMATO =
            DateTimeFormatter.ofPattern("d 'de' MMMM", Locale.forLanguageTag("es-PE"));

    private Limites() {
    }

    public static LocalDateTime proximoCambio(LocalDateTime ultimoCambio) {
        if (ultimoCambio == null) {
            return null;
        }
        LocalDateTime proximo = ultimoCambio.plusDays(DIAS_ENTRE_CAMBIOS);
        return proximo.isAfter(LocalDateTime.now()) ? proximo : null;
    }

    public static String fechaLegible(LocalDateTime fecha) {
        return fecha.format(FORMATO);
    }
}
