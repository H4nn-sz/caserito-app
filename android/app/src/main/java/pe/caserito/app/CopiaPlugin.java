package pe.caserito.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.provider.DocumentsContract;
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

    // Aparte de la llamada: al abrir el selector, Capacitor guarda los datos de la llamada en el estado de la pantalla,
    // que Android limita a cerca de 1 MB; con muchas ventas la app se cerraría.
    private volatile String contenido;

    @PluginMethod
    public void guardar(PluginCall call) {
        contenido = call.getString("contenido");
        if (contenido == null) {
            call.reject("Falta el contenido");
            return;
        }
        call.getData().remove("contenido");
        Intent elegir = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/json")
            .putExtra(Intent.EXTRA_TITLE, call.getString("nombre", "caserito-respaldo.json"));
        startActivityForResult(call, elegir, "elegido");
    }

    @ActivityCallback
    private void elegido(PluginCall call, ActivityResult resultado) {
        String texto = contenido;
        contenido = null;
        Intent datos = resultado.getData();
        Uri destino = datos == null ? null : datos.getData();
        if (call == null || (destino != null && texto == null)) {
            // Android cerró la app mientras se elegía la carpeta: no dejar un archivo vacío que parezca una copia
            borrar(destino);
            if (call != null) call.reject("No se pudo guardar la copia");
            return;
        }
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
                salida.write(texto.getBytes(StandardCharsets.UTF_8));
            } catch (Exception e) {
                borrar(destino);
                call.reject("No se pudo guardar la copia", e);
                return;
            }
            r.put("guardado", true);
            call.resolve(r);
        });
    }

    private void borrar(Uri archivo) {
        if (archivo == null) return;
        try {
            DocumentsContract.deleteDocument(getContext().getContentResolver(), archivo);
        } catch (Exception e) {
            // no todos los sitios (Drive, por ejemplo) permiten borrar
        }
    }
}
