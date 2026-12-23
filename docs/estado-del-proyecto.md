# Estado del proyecto

**Actualizado:** 23/12/2026. Sirve para continuar el trabajo en una conversación nueva sin leer las anteriores.
Quien termine un cambio importante actualiza este documento en el mismo commit.

## 1. Visión

- Caserito será para **todos los pequeños vendedores del Perú**. **Esta versión es solo para bodegas.**
  Después vendrán otras: ambulantes, puestos de mercado, puestos de ropa y más.
- Por eso, lo compartido (dictar una venta, el asistente) no debe depender del catálogo de bodega: cada rubro tendrá su catálogo.
- **Los errores son críticos.** La app no inventa productos, precios ni pagos, y el vendedor confirma antes de registrar.
- Algunos venden en la calle: la voz tiene que aguantar ruido.
- No es una app bancaria. De esas apps solo se toman referencias.

## 2. Pedidos del dueño que siguen vigentes

| Tema | Regla |
|---|---|
| Catálogo | Cada producto, presentación, precio y foto sale de tiendas reales del Perú. Primero se extraen los datos y después se arma el catálogo, una categoría a la vez. Ver [`catalogo/`](catalogo/README.md). |
| Fotos | Foto formal del producto, con **fondo transparente o blanco**. |
| IA | Se prefiere lo que **no genere costo por uso** (modelo abierto como Qwen, o dentro del celular) antes que APIs pagadas. |
| Voz | Usar la misma familia de modelo que su plugin ORB: Whisper. |

Las fotos actuales son de las tiendas y sirven para el prototipo. **Antes de usar la app con clientes o publicarla en una tienda hay que reemplazarlas** ([guía](fotos/guia-fotos.md)).

## 3. Qué ya funciona

| Función | Dónde está | Notas |
|---|---|---|
| Ventas, inventario, fiados, gastos, calculadora, reportes | `app.js` | Se guardan por `src/data/`. |
| Guardado en SQLite (Android) y en `localStorage` (web) | `src/data/sqlite.js`, `src/data/datos.js` | Al actualizar, la app pasa sola los datos a SQLite y comprueba que sean idénticos. **Sin probar en un celular real.** |
| Copia de seguridad a un archivo | Ajustes, `CopiaPlugin.java` | En Android el vendedor elige dónde guardarla. La copia automática de Google está apagada: los fiados y pagos no salen del celular sin que el dueño lo active. Todavía no se puede volver a cargar desde la app. |
| Primer arranque ("mi bodega" o datos de ejemplo), confirmación de venta, aviso de precios y repetidos, Deshacer al borrar todo, pantallas vacías | `app.js` | Falta probar en un celular real. |
| Catálogo de gaseosas (139 productos) y aguas (65) | `catalogo.js`, `docs/catalogo/` | Generado con `tools/catalogo/`. No se edita a mano. |
| Dictar venta y hablarle al asistente | `src/ui/voz.js`, `whisper.js`, `whisper-worker.js`, `tools/apk/incluir-voz.mjs` | Whisper `small` (q8, ~250 MB) **ya viene dentro del APK** (se baja al construir y se verifica con huella). En la web se baja una vez; mientras tanto usa el dictado de Chrome o el texto escrito. Sin probar en celular real: velocidad y memoria. |
| Asistente: preguntas generales, y por un producto o un cliente ("¿cuánta Inca Kola me queda?", "¿cuánto me debe Ana?") | `src/ui/asistente.js`, `app.js` | Sin IA y sin internet. Las reglas ya resuelven las 24 preguntas del examen; el examen se usó para ampliarlas, así que no mide cómo les irá con preguntas nuevas. |
| Escanear código de barras | `src/ui/escaner.js` | [Especificación](specs/escaner.md). |
| Nota de venta y recordatorio de fiado por WhatsApp | `app.js` | El vendedor revisa el mensaje antes de enviarlo. |
| Aviso en voz de pagos Yape/Plin y cuadre del día | `android/`, `src/ui/cuadre.js` | Solo Android. [Especificación](specs/aviso-pagos.md). |
| APK de Android | `android/`, `.github/workflows/apk.yml` | [Guía](instalar-apk.md). Hoy sale como APK **de prueba**. |
| Pruebas | `tests/` | `npm test` y `npm run test:e2e`; GitHub las corre en cada PR y en `main`. |

Web publicada: https://h4nn-sz.github.io/caserito-app/

## 4. Lo que todavía NO es real

- **La IA del asistente está integrada pero apagada de fábrica** (issue #9): las reglas responden primero y, si no entienden, Qwen elige qué consultar. Probada solo en la computadora con `qwen3:4b` (20 de 24 preguntas; las 4 fallas dijeron "no entendí"). Para celulares falta publicar `server/` ([pasos](../server/README.md)) y revisión de seguridad. El dictado de ventas sigue con reglas.
- **No hay nube.** Cada celular guarda lo suyo; si se desinstala la app, se pierde.
- La web sigue en `localStorage`. Medido en el navegador: con unas 60 ventas al día, **a los 14–18 meses se llena**. En Android ese límite ya no aplica (SQLite).

## 5. Pendientes

**Orden de prioridad de toda la app:** [`plan-general.md`](plan-general.md).

### Dependen del dueño
1. **Crear la llave de firma del APK** y cargar los 4 secretos en GitHub ([pasos](instalar-apk.md#llave-de-firma-una-sola-vez-la-hace-el-dueño-del-repositorio)). Al 05/12/2026 el repositorio no tiene ninguno. Un asistente no la crea ni la sube por su cuenta.
2. Cuando la llave esté: publicar la versión `v0.1.0` (tag) y comprobar que el APK sale firmado. Quien tenga el APK de prueba debe desinstalarlo antes, y pierde sus datos de prueba. Con eso se cierra el issue #3.
3. **Probar en un celular real** (nada de esto se ha probado en uno):
   - instalar el APK;
   - **SQLite:** actualizar encima de una instalación con datos y ver que sigan los mismos productos, ventas, fiados y stock; vender, cerrar la app y volver a abrirla;
   - guardar una copia de seguridad desde Ajustes, en Descargas y en Drive, **con muchas ventas** (los datos de ejemplo sirven);
   - «Empezar desde cero» también borra los avisos de Yape y Plin;
   - dictar una venta: micrófono, tiempo que tarda y aciertos con ruido;
   - escanear con la cámara;
   - aviso de Yape/Plin con pagos reales, y el cuadre.
4. **Prueba con 3 a 5 bodegas** ([guía](investigacion/guia-prueba-bodegas.md)).

### Encontrado en las revisiones del 23/12/2026, sin hacer todavía
- **Volver a cargar la copia de seguridad** desde la app. Es lo más importante: hoy la copia se guarda, pero no se puede usar.
- Pantalla de licencias: SQLCipher (viene con el plugin de SQLite) pide mostrar su aviso.
- La copia que queda en `localStorage` después de pasar a SQLite no se borra sola.
- Política CSP en `index.html`, y `file_paths.xml` más limitado.
- Ley 29733 (nombres de clientes con fiado): consultarlo con alguien que sepa de la ley.

### Por decidir
- **Base de datos.** Aprobada y en curso: SQLite en el celular y Supabase en la nube. Fases 1 y 2 hechas (la 2, sin probar en celular); sigue la 3. Plan en [`plan-base-de-datos.md`](plan-base-de-datos.md).
- **IA del asistente:** qué modelo y dónde corre. En ORB se usaron Qwen local y Claude Haiku en la nube.
- **Marca y landing** (PR [#11](https://github.com/H4nn-sz/caserito-app/pull/11), ya unido): falta elegir el logo y después cambiar el ícono y los colores de la app.

### Mascota
- **Pudi está desactivado por ahora** (2026-12-06): no se muestra en la landing ni en la guía de marca. Los archivos siguen en `marca/personaje/`; ver `marca/README.md` para volver a activarlo.

### Para Play Store (a futuro; confirmar requisitos vigentes antes de empezar)
Cuenta de desarrollador (pago único), prueba cerrada para cuentas personales nuevas, política de privacidad (Ley 29733), opción de borrar la cuenta, formato AAB y revisión de la política sobre acceso a notificaciones.

## 6. Notas técnicas que no se ven a simple vista

- **Whisper:** el modelo `base` se descartó porque confundía "Inca Kola" con "Coca-Cola". Se usa `onnx-community/whisper-small` con transformers.js, español forzado y la lista de productos como pista. La descarga va de unos 250 a 410 MB según el celular. En PC con WebGPU tarda unos 3–4 s por venta; solo con procesador, 12–19 s.
- **APK:** se construye en GitHub Actions. Capacitor 9, id `pe.caserito.app`.
- **Service worker:** al cambiar archivos de la web hay que subir la versión de `CACHE` en `sw.js` y agregar los archivos nuevos a `FILES`. Dentro del APK no se registra.
- **Avisos de pago:** los formatos de notificación salen de ejemplos publicados en proyectos sin licencia; el código de Caserito se escribió aparte, sin copiarlos.
- **Publicación:** hasta ahora, por decisión del dueño, los cambios de la sesión principal se publicaron directo en `main` con las pruebas en verde, aunque el flujo normal es rama y PR.
