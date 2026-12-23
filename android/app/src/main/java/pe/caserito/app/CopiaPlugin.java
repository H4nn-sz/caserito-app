package pe.caserito.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Guarda la copia de seguridad donde el bodeguero elija (Descargas, Drive…).
 * Dentro de la app Android no funcionan las descargas del navegador. No necesita permisos: el sistema da
 * acceso solo al archivo elegido.
 */
@CapacitorPlugin(name = "Copia")
public class CopiaPlugin extends Plugin {

    @PluginMethod
    public void guardar(PluginCall call) {
        if (call.getString("contenido") == null) {
            call.reject("Falta el contenido");
            return;
        }
        Intent elegir = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/json")
            .putExtra(Intent.EXTRA_TITLE, call.getString("nombre", "caserito-respaldo.json"));
        startActivityForResult(call, elegir, "elegido");
    }

    @ActivityCallback
    private void elegido(PluginCall call, ActivityResult resultado) {
        if (call == null) return;
        Intent datos = resultado.getData();
        Uri destino = datos == null ? null : datos.getData();
        JSObject r = new JSObject();
        if (resultado.getResultCode() != Activity.RESULT_OK || destino == null) {
            r.put("guardado", false); // el bodeguero canceló
            call.resolve(r);
            return;
        }
        // Escribir en Drive puede demorar: fuera del hilo de la pantalla
        execute(() -> {
            try (OutputStream salida = getContext().getContentResolver().openOutputStream(destino, "wt")) {
                if (salida == null) throw new java.io.IOException("sin acceso");
                salida.write(call.getString("contenido", "").getBytes(StandardCharsets.UTF_8));
            } catch (Exception e) {
                call.reject("No se pudo guardar la copia", e);
                return;
            }
            r.put("guardado", true);
            call.resolve(r);
        });
    }
}
