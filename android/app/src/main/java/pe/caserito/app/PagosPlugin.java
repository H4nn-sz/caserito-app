package pe.caserito.app;

import android.content.Intent;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Puente entre la pantalla de Ajustes (app.js) y el aviso de pagos. */
@CapacitorPlugin(name = "Pagos")
public class PagosPlugin extends Plugin {

    @PluginMethod
    public void estado(PluginCall call) {
        boolean permiso = NotificationManagerCompat.getEnabledListenerPackages(getContext())
            .contains(getContext().getPackageName());
        JSObject r = new JSObject();
        r.put("activado", Pagos.activado(getContext()));
        r.put("permiso", permiso);
        r.put("desde", Pagos.desde(getContext()));
        r.put("pagos", Pagos.lista(getContext(), "pagos"));
        r.put("dudosos", Pagos.lista(getContext(), "dudosos"));
        call.resolve(r);
    }

    @PluginMethod
    public void activar(PluginCall call) {
        Pagos.activar(getContext(), Boolean.TRUE.equals(call.getBoolean("activado", false)));
        estado(call);
    }

    /** "Empezar desde cero" borra también los avisos guardados: traen nombres de quien pagó. */
    @PluginMethod
    public void borrar(PluginCall call) {
        Pagos.borrar(getContext());
        call.resolve();
    }

    @PluginMethod
    public void pedirPermiso(PluginCall call) {
        getContext().startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        call.resolve();
    }

    @PluginMethod
    public void probar(PluginCall call) {
        ParserPago.Pago p = ParserPago.leer(ParserPago.YAPE, "Yape! GIANCARLO te envió un pago por S/ 20");
        Pagos.decir(getContext(), "Prueba. " + p.frase());
        call.resolve();
    }
}
