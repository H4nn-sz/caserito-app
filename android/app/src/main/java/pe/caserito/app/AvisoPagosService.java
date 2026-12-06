package pe.caserito.app;

import android.app.Notification;
import android.content.ComponentName;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import java.util.LinkedHashSet;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Escucha las notificaciones para anunciar los pagos de Yape y Plin.
 * Solo funciona si el bodeguero activó la opción y dio el permiso en Android.
 * Las notificaciones de cualquier otra app se descartan sin leerlas. Nada sale del celular.
 */
public class AvisoPagosService extends NotificationListenerService {

    private final LinkedHashSet<String> vistos = new LinkedHashSet<>();

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null || !ParserPago.esBilletera(sbn.getPackageName()) || !Pagos.activado(this)) return;
        Notification n = sbn.getNotification();
        if (n == null || (n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
        Bundle e = n.extras;
        CharSequence largo = e.getCharSequence(Notification.EXTRA_BIG_TEXT);
        CharSequence corto = e.getCharSequence(Notification.EXTRA_TEXT);
        String texto = largo != null ? largo.toString() : corto != null ? corto.toString() : "";

        // La misma notificación puede llegar dos veces cuando Android la actualiza
        String huella = sbn.getKey() + "|" + n.when + "|" + texto;
        if (!vistos.add(huella)) return;
        if (vistos.size() > 50) vistos.remove(vistos.iterator().next());

        ParserPago.Pago p = ParserPago.leer(sbn.getPackageName(), texto);
        try {
            if (p != null) {
                Pagos.guardar(this, "pagos", new JSONObject()
                    .put("ts", sbn.getPostTime()).put("billetera", p.billetera)
                    .put("nombre", p.nombre).put("monto", p.monto).put("codigo", p.codigo));
                Pagos.decir(this, p.frase());
            } else if (texto.contains("S/")) {
                // Aviso con dinero que no se entendió: se guarda para poder mejorar el lector. No se anuncia.
                Pagos.guardar(this, "dudosos", new JSONObject().put("ts", sbn.getPostTime()).put("texto", texto));
            }
        } catch (JSONException ignorado) {
            // un dato raro no debe detener los avisos siguientes
        }
    }

    @Override
    public void onListenerDisconnected() {
        requestRebind(new ComponentName(this, AvisoPagosService.class));
    }
}
