# Plan: conectar Caserito a una base de datos

**Fecha:** 05/12/2026. **Estado:** aprobado; fase 1 terminada el 13/12/2026; fase 2 programada el 23/12/2026, falta probarla en un celular real.

## 1. La decisión

No hay que elegir entre SQLite y Supabase: hacen trabajos distintos y se usan juntos.

| Opción | Qué es | Veredicto |
|---|---|---|
| **SQLite** | Base de datos dentro del celular | **Sí.** Es la principal: la app funciona sin internet. |
| **Supabase** (PostgreSQL) | Base de datos en la nube con cuentas y reglas de acceso | **Sí**, para respaldo y varios celulares. |
| **MySQL** | Servidor de base de datos | **No.** La app no puede conectarse directo con seguridad: habría que programar, alojar y proteger un servidor propio (cuentas, permisos, API). |

```
 Celular (APK)                                   Nube (Supabase, São Paulo)
 pantallas → API de datos → SQLite → cola  ──▶   PostgreSQL con reglas por negocio
                                       ◀──       cambios de otros celulares
```

- Una sola APK y una sola base en la nube para todos; cada negocio ve solo lo suyo.
- La cuenta es **opcional**. Sin cuenta, todo se queda en el celular.
- La web sigue guardando en el navegador (sirve de demostración); SQLite entra en la APK.

## 2. Punto de partida (revisado en el código)

1. `app.js` escribe directo en `localStorage` y no usa `src/data/datos.js` (issue #5).
2. La API de datos es **síncrona**. SQLite en Capacitor es **asíncrono**: hay que volver `async` la API y quienes la llaman. El comentario de `datos.js` que dice que se puede cambiar "sin tocar a quien la usa" no se cumple.
3. La interfaz hace cosas que la API no ofrece: quitar productos, renombrar categorías, deshacer venta, cobro de fiado, gasto y movimiento, y cambiar ajustes.
4. El "Deshacer" de una venta la borra, aunque el [contrato](modelo-datos.md) dice que las ventas no se borran.
5. Las fotos propias se guardan dentro del mismo JSON (ocupan mucho).
6. El APK de prueba obliga a desinstalar para actualizar: **con datos reales eso los borra**.

## 3. Fases

Cada fase se publica sola y deja la app funcionando. Tamaño: P (pequeña), M (mediana), G (grande).

### Fase 0 — Requisitos (P, la hace el dueño)
- Llave de firma del APK ([pasos](instalar-apk.md)).
- Aprobar este plan.

**Listo cuando:** un APK firmado se instala encima del anterior y conserva los datos.

### Fase 1 — Una sola puerta a los datos (G, issue #5)
- Completar la API: `eliminarProducto`/`restaurarProducto`, `renombrarCategoria`, `deshacerVenta`, `deshacerCobro`, `anularGasto`, `deshacerMovimiento`, `leerAjustes`/`guardarAjustes`.
- Volverla `async` y hacer que `app.js` use solo esa API. Sigue guardando en `localStorage`.
- "Deshacer venta" pasa a anularla, sin borrarla.
- Actualizar `modelo-datos.md`.

**Listo cuando:** `app.js` no escribe datos por su cuenta y todas las pruebas pasan.

### Fase 2 — SQLite en el celular (G, issue #4)
> **Hecho el 23/12/2026** con la versión 9.0.0 del plugin (la que corresponde a Capacitor 9). Detalle en [`modelo-datos.md`](modelo-datos.md#sqlite-app-android). Un cambio frente a lo planeado: las fotos propias van en una tabla aparte de SQLite, no como archivos, para que entren en la misma transacción.

- `@capacitor-community/sqlite` 8.x detrás de la misma API; `localStorage` queda para la web.
- Dinero en céntimos enteros. IDs nuevos en UUID. Productos y gastos se marcan como eliminados, no se borran.
- Stock: se guarda el número para mostrarlo rápido, y además cada cambio queda como movimiento (incluido el stock inicial). Así se puede recalcular y sincronizar.
- Fotos propias como archivos.
- Migración: respaldo → copia → comparar cantidad de registros, totales y stock → si algo no cuadra, se sigue con lo anterior. Los datos de demostración no se mezclan con los reales.
- Botón **Exportar mis datos**.

**Riesgo:** Capacitor 9 activa R8 en la versión final (Caserito lo tiene activo) y el plugin 8.x todavía no se ha probado con R8 ([issue 716](https://github.com/capacitor-community/sqlite/issues/716)). Probar el APK firmado; si falla, `minifyEnabled false`.

**Listo cuando:** en un celular real se actualiza una instalación con datos y no se pierde nada, sin internet.

### Fase 3 — La nube preparada (M)
Proyecto Supabase en `sa-east-1` (São Paulo). La región no se puede cambiar después. El esquema se guarda como migraciones en `supabase/`.

| Tabla | Contenido |
|---|---|
| `negocios` | nombre, **rubro**, dueño |
| `miembros` | usuario, negocio, rol (dueño o vendedor) |
| `productos` | como en el modelo, con `eliminado_en` |
| `ventas`, `venta_items` | precio y costo congelados; `anulada_en`, `pagada_en` |
| `movimientos` | entradas, salidas, stock inicial |
| `gastos` | con `anulado_en` |

Todas llevan `negocio_id`, `actualizado_en` (hora del servidor) y reglas de acceso por fila (RLS).

Seguridad:
- RLS activada y permisos revisados en **todas** las tablas.
- En la app solo va la clave **publicable**, que está pensada para eso si hay RLS. La clave `service_role`/secreta **nunca** va en la app ni en el repositorio. Hay que precisar esto en `CLAUDE.md`.
- No se suben: avisos de Yape/Plin (traen nombres de quien paga), audios ni el modelo de voz.

**Listo cuando:** pruebas automáticas demuestran que el negocio A no puede leer ni escribir nada del negocio B.

### Fase 4 — Cuenta y respaldo, un celular (M)
- Ajustes → **Guardar copia en la nube**, apagado de fábrica, explicando qué se sube.
- Entrar con Google (nativo en Android, con un plugin de terceros que hay que evaluar). Necesita la huella de la llave de firma.
- Cola de envío: cada cambio se anota en el celular en la misma operación y se sube cuando hay internet. Reenviar no duplica.
- Restaurar en un celular nuevo.
- Estado visible: "Todo guardado" o "3 cambios por subir".

**Listo cuando:** se borra la app, se instala de nuevo, se entra y vuelve todo; probado también cortando internet a mitad de la subida.

### Fase 5 — Varios celulares (G)
- Bajar cambios desde el último punto recibido.
- Ventas y movimientos solo se agregan, así no se pisan. El stock se recalcula con ellos.
- En la ficha de un producto gana el último cambio.
- Si dos celulares venden la última unidad sin internet, el stock queda en negativo y la app **avisa** para revisarlo; no borra ventas.
- Invitar a un vendedor; solo el dueño ve ganancias y costos (esto exige separar el acceso a esos datos en la base, no solo ocultarlos).

**Listo cuando:** dos celulares venden sin internet, se reconectan y ambos muestran lo mismo.

### Fase 6 — Antes de clientes reales (M)
- Pasar al plan Pro (copias diarias, sin pausas).
- Ensayar una restauración desde copia.
- Política de privacidad y permiso del usuario (Ley 29733). Los datos saldrían del Perú y los fiados traen nombres de terceros: **confirmarlo con alguien que sepa de la ley**.
- Borrar cuenta y datos desde la app.
- Registro de errores sin datos personales.

## 4. Sincronización: propia o PowerSync

Recomendado: **cola propia**. Casi todo son registros que solo se agregan, y no suma otra mensualidad.
Alternativa: [PowerSync](https://powersync.com/pricing) (gratis con límites; Pro desde US$49 al mes; su SDK de Capacitor figura [en beta](https://docs.powersync.com/client-sdks/reference/capacitor)). Revisarlo si la fase 5 se complica.

## 5. Costos de Supabase

Según [su página de precios](https://supabase.com/pricing), consultada el 05/12/2026:

| | Gratis | Pro |
|---|---|---|
| Precio | US$0 | desde US$25 al mes |
| Base de datos | 500 MB | 8 GB y luego se paga por GB |
| Usuarios activos al mes | 50 000 | 100 000 |
| Copias automáticas | no | diarias, 7 días |
| Pausa por inactividad | tras 1 semana | no |

Gratis para desarrollar y probar (fases 3 a 5). **Pro antes de guardar datos de clientes reales.**
Estimación sin medir: una bodega con 100 ventas al día ocuparía unas decenas de MB al año. Medirlo en la fase 4.

## 6. Orden y dependencias

`0 → 1 → 2 → 3 → 4 → 5 → 6`. La fase 1 puede empezar sin la llave; la 2 puede programarse, pero no entregarse a nadie con datos reales sin ella. La 3 puede avanzar en paralelo a la 2.

Con las fases 0 a 4 ya hay valor: datos seguros en el celular y recuperables si se pierde. La fase 5 puede esperar a que las bodegas de prueba la pidan.

## 7. Lo que tiene que hacer el dueño

- Crear la llave de firma.
- Crear la cuenta y el proyecto de Supabase, y el acceso de Google.
- Pagar Pro cuando haya clientes reales.
- Revisar la política de privacidad.
