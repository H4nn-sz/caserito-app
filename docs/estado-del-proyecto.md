# Estado del proyecto

**Actualizado:** 26/12/2026. Sirve para continuar el trabajo en una conversación nueva sin leer las anteriores.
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
| Ventas, inventario, fiados, gastos, calculadora, reportes | `app.js` | Datos en `localStorage` (`caserito_v1`). |
| Campanita: pagos de Yape y Plin (BBVA) con nombre, monto y hora | `app.js` (`openPagos`) | Solo en el APK; usa los avisos de [`specs/aviso-pagos.md`](specs/aviso-pagos.md). Falta probar en un celular real. |
| Primer arranque ("mi bodega" o datos de ejemplo), confirmación de venta, aviso de precios y repetidos, Deshacer al borrar todo, pantallas vacías | `app.js` | Falta probar en un celular real. |
| Catálogo de gaseosas (139 productos de 23 marcas) | `catalogo.js`, `docs/catalogo/` | Generado con `tools/catalogo/`. No se edita a mano. |
| Dictar venta y hablarle al asistente | `src/ui/voz.js`, `whisper.js`, `whisper-worker.js`, `tools/apk/incluir-voz.mjs` | Whisper `small` (q8, ~250 MB) **ya viene dentro del APK** (se baja al construir y se verifica con huella). En la web se baja una vez; mientras tanto usa el dictado de Chrome o el texto escrito. Sin probar en celular real: velocidad y memoria. |
| Escanear código de barras | `src/ui/escaner.js` | [Especificación](specs/escaner.md). |
| Nota de venta y recordatorio de fiado por WhatsApp | `app.js` | El vendedor revisa el mensaje antes de enviarlo. |
| Aviso en voz de pagos Yape/Plin y cuadre del día | `android/`, `src/ui/cuadre.js` | Solo Android. [Especificación](specs/aviso-pagos.md). |
| APK de Android | `android/`, `.github/workflows/apk.yml` | [Guía](instalar-apk.md). Hoy sale como APK **de prueba**. |
| Pruebas | `tests/` | `npm test` y `npm run test:e2e`; GitHub las corre en cada PR y en `main`. |

Web publicada: https://h4nn-sz.github.io/caserito-app/

## 4. Lo que todavía NO es real

- **La IA del asistente conversa, conoce toda la app y busca en internet si se lo piden** (issue #9). Apagada de fábrica. Pide los datos a la app con consultas de solo lectura y la app comprueba sus cifras; si falla o se acaba el cupo, responden las reglas. Probada solo en la computadora con un modelo local; falta publicar `server/` con Gemma 4 ([pasos](../server/README.md)) y probar en celulares.
- **No hay base de datos ni nube.** Cada celular guarda lo suyo; si se desinstala la app, se pierde.
- La app ya guarda solo por `src/data/` (fase 1 lista), pero sigue en `localStorage`: falta SQLite (issue #4, fase 2). Medido en el navegador: con unas 60 ventas al día, **a los 14–18 meses se llena**.

## 5. Pendientes

**Orden de prioridad de toda la app:** [`plan-general.md`](plan-general.md).

### Dependen del dueño
1. **Crear la llave de firma del APK** y cargar los 4 secretos en GitHub ([pasos](instalar-apk.md#llave-de-firma-una-sola-vez-la-hace-el-dueño-del-repositorio)). Al 05/12/2026 el repositorio no tiene ninguno. Un asistente no la crea ni la sube por su cuenta.
2. Cuando la llave esté: publicar la versión `v0.1.0` (tag) y comprobar que el APK sale firmado. Quien tenga el APK de prueba debe desinstalarlo antes, y pierde sus datos de prueba. Con eso se cierra el issue #3.
3. **Probar en un celular real** (nada de esto se ha probado en uno):
   - instalar el APK;
   - dictar una venta: micrófono, tiempo que tarda y aciertos con ruido;
   - escanear con la cámara;
   - aviso de Yape/Plin con pagos reales, y el cuadre.
4. **Prueba con 3 a 5 bodegas** ([guía](investigacion/guia-prueba-bodegas.md)).

### Por decidir
- **Base de datos.** Aprobada y en curso: SQLite en el celular y Supabase en la nube. Fase 1 hecha; sigue la fase 2. Plan en [`plan-base-de-datos.md`](plan-base-de-datos.md).
- **IA del asistente:** decidido por el dueño el 26/12/2026: una IA que converse y busque en internet. Se eligió Gemma 4 26B en Cloudflare (gratis con límite diario) y Tavily para buscar.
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
