package pe.caserito.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.speech.tts.TextToSpeech;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Opción activada/desactivada, últimos pagos (solo en el celular) y la voz. */
final class Pagos {

    private static final String PREFS = "caserito_pagos";
    private static final int MAXIMO = 500; // un día movido completo, para el cuadre

    private static TextToSpeech voz;
    private static boolean vozLista;
    private static final List<String> enEspera = new ArrayList<>();

    private Pagos() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static boolean activado(Context c) {
        return prefs(c).getBoolean("activado", false);
    }

    static void activar(Context c, boolean si) {
        SharedPreferences.Editor e = prefs(c).edit().putBoolean("activado", si);
        if (si && !activado(c)) e.putLong("desde", System.currentTimeMillis());
        e.apply();
    }

    /** Desde cuándo están activados los avisos: el cuadre no juzga ventas anteriores. */
    static long desde(Context c) {
        return prefs(c).getLong("desde", 0);
    }

    static JSONArray lista(Context c, String clave) {
        try {
            return new JSONArray(prefs(c).getString(clave, "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    /** Agrega al inicio y recorta. */
    static synchronized void guardar(Context c, String clave, JSONObject dato) {
        JSONArray antes = lista(c, clave);
        JSONArray ahora = new JSONArray();
        ahora.put(dato);
        for (int i = 0; i < antes.length() && i < MAXIMO - 1; i++) ahora.put(antes.opt(i));
        prefs(c).edit().putString(clave, ahora.toString()).apply();
    }

    static synchronized void borrar(Context c) {
        prefs(c).edit().remove("pagos").remove("dudosos").apply();
    }

    static synchronized void decir(Context c, String frase) {
        if (voz != null && vozLista) {
            hablar(frase);
            return;
        }
        enEspera.add(frase);
        if (voz != null) return;
        voz = new TextToSpeech(c.getApplicationContext(), estado -> listo(estado));
    }

    private static synchronized void listo(int estado) {
        if (estado != TextToSpeech.SUCCESS) {
            voz = null; // el siguiente aviso vuelve a intentar
            enEspera.clear();
            return;
        }
        for (Locale l : new Locale[] { new Locale("es", "PE"), new Locale("es", "US"), new Locale("es", "ES") }) {
            if (voz.setLanguage(l) >= TextToSpeech.LANG_AVAILABLE) break;
        }
        voz.setAudioAttributes(new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build());
        vozLista = true;
        for (String f : enEspera) hablar(f);
        enEspera.clear();
    }

    private static void hablar(String frase) {
        voz.speak(frase, TextToSpeech.QUEUE_ADD, null, "pago" + System.nanoTime());
    }
}
