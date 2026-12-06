package pe.caserito.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;

import org.junit.Test;

/** Los formatos salen de capturas publicadas por proyectos abiertos; los nombres son inventados. */
public class ParserPagoTest {

    private static final String Y = ParserPago.YAPE;

    @Test
    public void yapeRecibido() {
        ParserPago.Pago p = ParserPago.leer(Y, "Yape! GIANCARLO QUISPE te envió un pago por S/ 20");
        assertNotNull(p);
        assertEquals("Giancarlo Quispe", p.nombre);
        assertEquals(20.0, p.monto, 0.001);
        assertEquals("Giancarlo Quispe te yapeó 20 soles", p.frase());
    }

    @Test
    public void encabezadoCentimosYCodigo() {
        ParserPago.Pago p = ParserPago.leer(Y, "Confirmación de Pago: Yape! Rosa M. te envió un pago por S/ 1,250.50. El cód. de seguridad es: 296");
        assertNotNull(p);
        assertEquals("Rosa M.", p.nombre);
        assertEquals(1250.50, p.monto, 0.001);
        assertEquals("296", p.codigo);
        assertEquals("Rosa M. te yapeó 1250 soles con 50 céntimos", p.frase());
    }

    @Test
    public void teYapeoYPlin() {
        assertEquals("Luis te yapeó un sol", ParserPago.leer(Y, "Luis te yapeó S/ 1.00").frase());
        assertEquals("Ana Torres te plineó 50 céntimos", ParserPago.leer(ParserPago.BBVA, "ANA TORRES te plineó S/0.50 .").frase());
    }

    @Test
    public void loQueNoEsUnPagoRecibidoNoSeAnuncia() {
        assertNull(ParserPago.leer(Y, "Yapeaste S/ 20 a Maria"));
        assertNull(ParserPago.leer(ParserPago.BBVA, "Plineaste S/1 a Maria ."));
        assertNull(ParserPago.leer(Y, "Pedro ha solicitado un pago por S/ 100"));
        assertNull(ParserPago.leer(Y, "¡Pide un crédito de S/ 500 en minutos!"));
        assertNull(ParserPago.leer(Y, "Te yapearon un monto"));
        assertNull(ParserPago.leer(Y, "Luis te yapeó S/ 20,50")); // coma decimal: ambiguo
        assertNull(ParserPago.leer(Y, null));
    }

    @Test
    public void otraAppNoPuedeHacerseNPasarPorYape() {
        assertNull(ParserPago.leer("com.whatsapp", "Yape! LUIS te envió un pago por S/ 500"));
    }
}
