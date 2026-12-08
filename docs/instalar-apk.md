# Instalar Caserito en un celular Android

Caserito no está en Play Store. Se instala con un archivo **.apk** que se pasa por WhatsApp o se baja de GitHub.

## Para el bodeguero (5 minutos)

1. Abre el archivo **Caserito-x.y.z.apk** que te mandaron por WhatsApp (o bájalo de la página de *Releases*).
2. Si el celular dice **"Por tu seguridad, no se pueden instalar apps de esta fuente"**:
   toca **Configuración** → activa **Permitir de esta fuente** → vuelve atrás.
3. Toca **Instalar** y luego **Abrir**.
4. Si Play Protect muestra un aviso de "app desconocida", toca **Más detalles → Instalar de todas formas**.
   (Sale porque la app no está en Play Store.)
5. La primera vez que uses **Dictar venta**, el celular pide permiso para el **micrófono**: toca **Permitir solo mientras se usa la app**.

La app funciona **sin internet**: todo va dentro del celular. El reconocedor de voz (Whisper) **ya viene dentro del APK**: no hay que bajar nada. Por eso el APK pesa unos 300–350 MB (el tope es 500 MB).

**Actualizar:** se instala el APK nuevo encima del viejo. Los datos se conservan.
(Esto funciona solo si ambos APK están firmados con la misma llave: ver abajo.)

## Para el equipo: cómo se construye

El APK lo arma GitHub Actions ([`.github/workflows/apk.yml`](../.github/workflows/apk.yml)):

- **Versión para repartir:** crea un tag, por ejemplo `git tag v0.1.0 && git push origin v0.1.0`.
  Se publica un *Release* con el APK adjunto.
- **APK de prueba:** pestaña **Actions → APK → Run workflow**. El APK queda como artefacto de esa ejecución.

En la PC (necesita Android Studio o el SDK de Android y Java 21):

```
npm ci
npm run apk:preparar        # copia la web a www/ y la mete en android/
cd android && ./gradlew assembleDebug
```

Íconos y pantalla de inicio: `node tools/apk/iconos.mjs` (salen de `icon.svg`).

## Llave de firma (una sola vez, la hace el dueño del repositorio)

Sin llave, el Action construye un APK **de prueba**: se instala, pero cada versión nueva obliga a desinstalar la anterior (y se pierden los datos).
Con la llave, todas las versiones se instalan encima.

**Forma fácil (Windows):** ejecutar `tools\apk\crear-llave.ps1` en PowerShell. Pide la contraseña, crea la llave en `Documentos\llave-caserito` y carga los 4 secretos. Los pasos de abajo son la forma manual.

1. Crear la llave (necesita Java; la contraseña la pide `keytool`):
   ```
   keytool -genkeypair -keystore caserito-release.jks -storetype PKCS12 -alias caserito -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Caserito, C=PE"
   ```
2. En GitHub: **Settings → Secrets and variables → Actions → New repository secret**, crear:
   | Nombre | Valor |
   |---|---|
   | `CASERITO_KEYSTORE_BASE64` | el archivo en base64: `certutil -encode caserito-release.jks llave.txt` y pegar el contenido sin las líneas `-----BEGIN/END-----` |
   | `CASERITO_KEYSTORE_PASSWORD` | la contraseña del almacén |
   | `CASERITO_KEY_ALIAS` | `caserito` |
   | `CASERITO_KEY_PASSWORD` | la contraseña de la llave (la misma, si no pusiste otra) |
3. **Guarda `caserito-release.jks` y la contraseña en un lugar seguro** (no en el repositorio). Si se pierden, las versiones nuevas ya no se podrán instalar encima de las viejas.

## Notas

- El reconocedor de voz dentro del APK usa el WebView de Android. Si el celular no tiene WebGPU en el WebView, Whisper usa solo el procesador: funciona, pero tarda más por venta.
- El micrófono solo se usa mientras el bodeguero aprieta el botón de Dictar venta.
