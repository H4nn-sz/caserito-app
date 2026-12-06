package pe.caserito.app;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Convierte el texto de una notificación de Yape o Plin en un pago recibido.
 * Regla: ante la duda no se anuncia nada (un anuncio falso haría entregar mercadería sin cobrar).
 * Java puro, sin Android, para poder probarlo (ParserPagoTest).
 */
public final class ParserPago {

    public static final String YAPE = "com.bcp.innovacxion.yapeapp";
    public static final String BBVA = "com.bbva.nxt_peru";

    public static final class Pago {
        public final String billetera;
        public final String nombre;
        public final double monto;
        public final String codigo; // código de seguridad de Yape, si viene

        Pago(String billetera, String nombre, double monto, String codigo) {
            this.billetera = billetera;
            this.nombre = nombre;
            this.monto = monto;
            this.codigo = codigo;
        }

        public String frase() {
            String verbo = "Plin".equals(billetera) ? "te plineó" : "te yapeó";
            return nombre + " " + verbo + " " + enSoles(monto);
        }
    }

    // "<Nombre> te envió un pago por S/ 20" y variantes. El nombre, el verbo y el monto van seguidos.
    private static final Pattern ENTRANTE = Pattern.compile(
        "^\\s*(?:confirmaci[oó]n\\s+de\\s+pago\\s*:?\\s*)?(?:¡?\\s*(?:yape|plin)\\s*!\\s*)?"
            + "(.{2,60}?)\\s+te\\s+(?:envi[oó]\\s+un\\s+pago\\s+por|yape[oó]|ha\\s+yapeado|pline[oó])"
            + "\\s+S/\\s?([0-9][0-9.,]*)",
        Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    private static final Pattern CODIGO = Pattern.compile(
        "c[oó]d(?:igo)?\\.?\\s*(?:de\\s+)?seguridad(?:\\s+es)?\\s*:?\\s*([0-9]{3})",
        Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    // Montos que se entienden sin ambigüedad: 20 · 20.5 · 1,250.50
    private static final Pattern MONTO = Pattern.compile("^(?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:\\.[0-9]{1,2})?$");

    private ParserPago() {}

    public static boolean esBilletera(String paquete) {
        return YAPE.equals(paquete) || BBVA.equals(paquete);
    }

    /** Devuelve el pago, o null si no es claramente un pago RECIBIDO. */
    public static Pago leer(String paquete, String texto) {
        if (!esBilletera(paquete) || texto == null) return null;
        // Un pedido de cobro no es un pago
        if (texto.toLowerCase(Locale.ROOT).contains("solicit")) return null;
        Matcher m = ENTRANTE.matcher(texto);
        if (!m.find()) return null;
        String numero = m.group(2).replaceAll("[.,]+$", "");
        if (!MONTO.matcher(numero).matches()) return null;
        double monto = Double.parseDouble(numero.replace(",", ""));
        if (monto <= 0) return null;
        String nombre = ordenar(m.group(1));
        if (nombre.isEmpty()) return null;
        Matcher c = CODIGO.matcher(texto);
        return new Pago(YAPE.equals(paquete) ? "Yape" : "Plin", nombre, monto, c.find() ? c.group(1) : "");
    }

    // "GIANCARLO QUISPE" → "Giancarlo Quispe" (en mayúsculas la voz a veces deletrea)
    static String ordenar(String nombre) {
        StringBuilder out = new StringBuilder();
        for (String p : nombre.trim().split("\\s+")) {
            if (p.isEmpty()) continue;
            if (out.length() > 0) out.append(' ');
            out.append(p.substring(0, 1).toUpperCase(Locale.ROOT)).append(p.substring(1).toLowerCase(Locale.ROOT));
        }
        return out.toString();
    }

    static String enSoles(double monto) {
        long centimos = Math.round(monto * 100);
        long soles = centimos / 100;
        long resto = centimos % 100;
        String s = soles == 1 ? "un sol" : soles + " soles";
        String c = resto == 1 ? "un céntimo" : resto + " céntimos";
        if (resto == 0) return s;
        return soles == 0 ? c : s + " con " + c;
    }
}
