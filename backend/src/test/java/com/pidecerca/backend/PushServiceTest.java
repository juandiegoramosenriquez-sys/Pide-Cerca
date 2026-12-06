package com.pidecerca.backend;

import com.pidecerca.backend.entity.Usuario;
import com.pidecerca.backend.exception.ApiException;
import com.pidecerca.backend.repository.SuscripcionPushRepository;
import com.pidecerca.backend.service.PushService;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;

import java.math.BigInteger;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.ECPrivateKey;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;

class PushServiceTest {

    private final SuscripcionPushRepository repositorio = mock(SuscripcionPushRepository.class);

    @Test
    void sinClavesQuedaApagadoYNoHaceNada() {
        PushService servicio = new PushService(repositorio, "", "", "mailto:prueba@pidecerca.com");

        assertFalse(servicio.activo());
        assertEquals("", servicio.clavePublica());

        servicio.enviar(new Usuario(), "Hola", "Mundo", "/");
        verifyNoInteractions(repositorio);
    }

    @Test
    void conClavesInvalidasQuedaApagado() {
        PushService servicio = new PushService(repositorio, "no-es-una-clave", "tampoco", "mailto:prueba@pidecerca.com");

        assertFalse(servicio.activo());
    }

    @Test
    void noPermiteSuscribirseConElServicioApagado() {
        PushService servicio = new PushService(repositorio, "", "", "mailto:prueba@pidecerca.com");

        assertThrows(ApiException.class, () -> servicio.suscribir(new Usuario(), "https://x", "a", "b"));
        verifyNoInteractions(repositorio);
    }

    @RepeatedTest(20)
    void conClavesValidasQuedaActivo() throws Exception {
        KeyPairGenerator generador = KeyPairGenerator.getInstance("EC");
        generador.initialize(new ECGenParameterSpec("secp256r1"));
        KeyPair par = generador.generateKeyPair();
        ECPublicKey publica = (ECPublicKey) par.getPublic();
        ECPrivateKey privada = (ECPrivateKey) par.getPrivate();

        byte[] punto = new byte[65];
        punto[0] = 4;
        System.arraycopy(a32(publica.getW().getAffineX()), 0, punto, 1, 32);
        System.arraycopy(a32(publica.getW().getAffineY()), 0, punto, 33, 32);

        Base64.Encoder codificador = Base64.getUrlEncoder().withoutPadding();
        PushService servicio = new PushService(repositorio, codificador.encodeToString(punto), codificador.encodeToString(a32(privada.getS())), "mailto:prueba@pidecerca.com");

        assertTrue(servicio.activo());
    }

    private static byte[] a32(BigInteger valor) {
        byte[] bytes = valor.toByteArray();
        byte[] salida = new byte[32];
        int largo = Math.min(bytes.length, 32);
        System.arraycopy(bytes, bytes.length - largo, salida, 32 - largo, largo);
        return salida;
    }
}
