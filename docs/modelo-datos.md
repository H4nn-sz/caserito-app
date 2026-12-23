# Modelo de datos (contrato entre agentes)

Dueño: agente **datos**. Cualquier cambio a este documento va en el mismo PR que el cambio de código,
y frontend + ia deben revisarlo.

Dónde se guarda:

- **En la web:** un solo objeto JSON en `localStorage`, clave `caserito_v1`.
- **En la app Android:** SQLite dentro del celular (`src/data/sqlite.js`), con las mismas entidades. Ver [SQLite](#sqlite-app-android).

La app lee y guarda **solo** por la API de `src/data/datos.js` (ver abajo): las pantallas no saben cuál de los dos se usa.
Destino (fase 3 en adelante): sincronización opcional en la nube.

## Convenciones

- Dinero: número en soles con 2 decimales (`2.5` = S/ 2.50). En SQLite se guarda como **céntimos enteros** (`250`) para evitar errores de redondeo.
- Fechas: `ts` = milisegundos Unix (`Date.now()`), hora local de Lima.
- IDs: texto único con prefijo por entidad (`p…`, `s…`, `m…`, `g…`). Los nuevos llevan un UUID después del prefijo; los antiguos se conservan.
- Nada se borra físicamente: las ventas se anulan con `voided: true`; los productos quitados y los movimientos y gastos deshechos
  pasan a listas aparte (`removedProducts`, `voidedMoves`, `voidedExpenses`). La única excepción son `empezarDeCero` y `restaurarDemo`.

## Entidades

### Estado raíz
```js
{
  version: 2,              // sube cuando cambia el esquema (requiere migración)
  demo?: 3,                // solo en datos de demostración: qué versión de la demo generó data.js (3 = gaseosas verificadas en tiendas)
  shopName: "Bodega Doña Rosa",
  ownerName?: "Rosa",      // cómo se llama la persona: el saludo y el asistente le hablan por su nombre
  mode: "simple" | "completo",
  hideAmounts?: boolean,   // ocultar montos en pantalla
  products: Producto[],
  sales: Venta[],
  moves: Movimiento[],
  expenses: Gasto[],
  removedProducts?: Producto[],  // quitados de la lista: llevan deletedAt y deletedIndex
  voidedMoves?: Movimiento[],    // deshechos: llevan voidedAt
  voidedExpenses?: Gasto[]       // anulados: llevan voidedAt
}
```

### Producto
| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | `p…` |
| `emoji`? | string | ícono visible si no hay foto |
| `name` | string | "Leche evaporada tarro" |
| `cat` | string | Gaseosas, Aguas, Bebidas, Abarrotes, Panadería, Snacks, Limpieza, Cuidado, Otros |
| `cost` | number | costo unitario (último conocido) |
| `price` | number | precio de venta unitario |
| `stock` | integer | unidades actuales |
| `min` | integer | por debajo o igual → "por acabarse" |
| `sku`? | string | código del catálogo (`catalogo.js`), ej. `"ik-500"`; une el producto con su ficha del catálogo |
| `brand`? | string | marca |
| `size`? | string | presentación, ej. "500 ml" |
| `img`? | string | foto: ruta relativa (`img/productos/…`) o foto del celular como dataURL (`data:image/…`). No se aceptan enlaces externos (`http…`). Ojo: una dataURL ocupa espacio en el almacenamiento |
| `barcode`? | string | código de barras |

Los campos opcionales (`sku`, `brand`, `size`, `img`, `barcode`) son texto; `guardarProducto` los guarda y `listarProductos` los devuelve.
Enviar uno vacío (`""` o `null`) lo quita del producto.

### Venta
| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | `s…` |
| `ts` | number | momento de la venta |
| `items` | `{ pid, qty, price, cost }[]` | precio y costo **congelados** al momento de vender |
| `total` | number | suma de `qty × price` |
| `method` | `"efectivo" \| "yape" \| "plin" \| "fiado"` | |
| `customer`? | string | obligatorio si `method = "fiado"`; opcional en los demás métodos |
| `paid`? | boolean | solo fiado: `false` = te deben |
| `voided` | boolean | `true` = venta anulada (no cuenta en reportes y devolvió su stock). Desde `version: 2` |

Ganancia de una venta = `Σ qty × (price − cost)`.
Toda venta registrada **descuenta stock** del producto; anularla lo devuelve (una sola vez).

### Movimiento de inventario
| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | `m…` |
| `ts` | number | |
| `pid` | string | producto |
| `type` | `"in" \| "out"` | entrada (compra) o salida (merma, consumo propio, regalo) |
| `qty` | integer | siempre positivo |
| `note` | string | motivo |

| `cost`? | number | solo entradas que cambiaron el costo: el costo nuevo |
| `prevCost`? | number | costo que había antes (para poder deshacer) |

Las ventas **no** generan movimiento: el stock vendido se calcula desde `sales`.

### Gasto
| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | `g…` |
| `ts` | number | |
| `concept` | string | Alquiler, Luz, Agua, Bolsas… |
| `amount` | number | |

## Cálculos oficiales (usar siempre estos)

- Todas las sumas de dinero se hacen en **céntimos enteros** y se devuelven en soles con 2 decimales.
- Un periodo `{ desde, hasta }` incluye `desde` y excluye `hasta` (`desde ≤ ts < hasta`). Sin periodo = todo.
- **Ganancia bruta** (periodo) = Σ ganancia de ventas no anuladas.
- **Ganancia neta** = ganancia bruta − gastos del periodo.
- **Ticket promedio** = ventas / número de ventas (no anuladas).
- **Días que alcanza el stock** = `stock / (unidades vendidas últimos 30 días / 30)`.
- **Pedido sugerido** = `max(min × 2 − stock, ceil(venta diaria 14d × 7) − stock, 1)`.

## API de datos

El agente **datos** expone estas funciones en `src/data/`. Frontend e IA usan **solo estas**, nunca leen el almacenamiento directo.

**Todas devuelven una Promesa** (con SQLite detrás serán asíncronas de verdad). Los tipos de abajo son lo que entrega la Promesa.
`periodo` = `{ desde?, hasta? }`.

### Productos y categorías

| Función | Devuelve | Notas |
|---|---|---|
| `listarProductos({ categoria?, soloStockBajo?, incluirEliminados? })` | `Producto[]` | `incluirEliminados` agrega al final los quitados (traen `deletedAt`), para mostrar su nombre en ventas antiguas |
| `guardarProducto(producto)` | `Producto` | sin `id` crea; con `id` cambia solo lo enviado |
| `eliminarProducto(id \| id[])` | `void` | quita de la lista sin borrar |
| `restaurarProducto(id \| id[])` | `void` | deshace; cada uno vuelve a su posición (pasar juntos los quitados juntos) |
| `renombrarCategoria(anterior, nueva, { ids? })` | `{ anterior, nueva, ids }` | `ids` = productos que cambiaron. Para deshacer: `renombrarCategoria(r.nueva, r.anterior, { ids: r.ids })` |

### Ventas y fiados

| Función | Devuelve | Notas |
|---|---|---|
| `listarVentas({ desde?, hasta?, incluirAnuladas? })` | `Venta[]` | por defecto sin anuladas |
| `obtenerVenta(id)` | `Venta` | también si está anulada |
| `registrarVenta({ items: { pid, qty }[], method, customer? })` | `Venta` | descuenta stock |
| `anularVenta(id)` | `void` | marca `voided` y devuelve stock |
| `deshacerVenta(id)` | `void` | lo mismo que `anularVenta`: el "Deshacer" de una venta recién hecha la anula, no la borra |
| `restaurarVenta(id)` | `void` | deshace una anulación; `SIN_STOCK` si ya no alcanza |
| `cobrarFiado(ventaId)` | `void` | |
| `deshacerCobro(ventaId)` | `void` | vuelve a quedar pendiente |
| `fiadosPendientes()` | `Venta[]` | |

### Inventario y gastos

| Función | Devuelve | Notas |
|---|---|---|
| `listarMovimientos({ pid?, desde?, hasta? })` | `Movimiento[]` | sin los deshechos |
| `registrarMovimiento({ pid, type, qty, note?, cost? })` | `Movimiento` | |
| `deshacerMovimiento(id)` | `void` | devuelve el stock (y el costo, si nadie lo cambió después) |
| `listarGastos(periodo?)` | `Gasto[]` | sin los anulados |
| `registrarGasto({ concept, amount })` | `Gasto` | |
| `anularGasto(id)` | `void` | |

### Consultas

| Función | Devuelve |
|---|---|
| `resumen(periodo?)` | `{ total, cost, profit, count, avg, gastos }` |
| `estadisticasProductos(periodo?)` | `{ producto, qty, total, profit }[]` (sin los quitados) |
| `stockBajo()` | `Producto[]` |

### Ajustes, copia y reinicio

| Función | Devuelve | Notas |
|---|---|---|
| `leerAjustes()` | `{ shopName, ownerName, mode, hideAmounts, demo }` | `demo` es booleano |
| `guardarAjustes({ shopName?, ownerName?, mode?, hideAmounts? })` | los ajustes ya guardados | cambia solo lo enviado; `shopName` vacío se rechaza; `ownerName: ''` lo borra |
| `esNuevo()` | `boolean` | `true` si en este celular no había nada guardado: se muestra la bienvenida |
| `exportarDatos()` | estado raíz completo (copia) | para la copia de seguridad |
| `restaurarDemo()` | `void` | **reemplaza todo** por la demo. La pantalla confirma antes y ofrece Deshacer con `restaurarCopia` |
| `empezarDeCero()` | `void` | **borra todo** salvo nombre de la bodega y de la persona. La pantalla debe confirmar antes; ofrece Deshacer con `restaurarCopia` |
| `restaurarCopia(estado)` | `void` | reemplaza todo por un estado obtenido antes con `exportarDatos()`. Solo para el Deshacer de las dos anteriores (la copia vive en memoria) |

No pasan por esta API las preferencias de cada celular (`caserito_tema`, `caserito_ia`, `caserito_whisper`) ni los avisos de
pago de Yape/Plin, que guarda el plugin nativo de Android.

Cómo usarla:

```js
// Navegador (después de catalogo.js y data.js):  <script src="src/data/datos.js"></script>
const datos = CaseritoDatos.crearDatos();          // usa localStorage, CASERITO_DEMO y CASERITO_CATALOGO
const venta = await datos.registrarVenta({ items: [{ pid, qty: 2 }], method: 'yape' });
// Node / pruebas:
const { crearDatos } = require('./src/data/datos.js');
const datos = crearDatos({ storage, semilla, demo, catalogo, ahora }); // todo inyectable
```

Reglas de la API:

- Todo lo que devuelve es **copia**: cambiar el objeto devuelto no cambia los datos guardados.
- Las operaciones de una instancia se atienden **de una en una, en el orden en que se piden**, aunque no se esperen.
  Los parámetros se copian al llamar. Usar **una sola instancia** en toda la app.
- Los errores llegan como **rechazo** de la Promesa (usar `await` dentro de `try`). Solo `crearDatos` lanza directo (`SIN_ALMACEN`).
- `items` de `registrarVenta` es `{ pid, qty }[]`; precio y costo los pone la capa de datos desde el producto.
  Líneas repetidas del mismo producto se juntan.
- Repetir `anularVenta`, `restaurarVenta`, `cobrarFiado`, `deshacerCobro`, `eliminarProducto`, `restaurarProducto`,
  `deshacerMovimiento` o `anularGasto` no hace nada (el stock no se mueve dos veces).
- Anular o recuperar una venta, o deshacer un movimiento, ajusta el stock también si el producto está quitado.
- `registrarMovimiento` con `cost` solo se acepta en entradas (`type: "in"`) y actualiza el costo del producto.
- `guardarProducto` valida los números e imagen de un producto existente solo si cambian, así un dato antiguo raro
  no impide guardar lo demás.
- `resumen` y `estadisticasProductos` ignoran ventas anuladas; `fiadosPendientes` también.
- Los parámetros opcionales aceptan `undefined` o `null`. En un periodo, `desde`/`hasta` deben ser números (ms Unix);
  cualquier otra cosa da `DATO_INVALIDO` (nunca un resumen en cero sin aviso).
- Montos de dinero: número ≥ 0 y menor a S/ 10 000 000.
- Si no se puede guardar (almacén lleno), la operación falla con `SIN_ESPACIO` y **no queda nada a medias**.
- Antes de usar los datos se vuelve a leer la clave si cambió (otra pestaña u otra instancia), para no pisar cambios ajenos.
  Aun así, **nadie más debe escribir `caserito_v1`**: (hay que pasar siempre por la API),
  no se deben usar las dos cosas a la vez sobre los mismos datos.
- Los errores son `Error` con `name = "ErrorDatos"`, un `codigo` y un `message` en español listo para mostrar:

  | `codigo` | Cuándo |
  |---|---|
  | `DATO_INVALIDO` | faltan datos o tienen un formato incorrecto |
  | `NO_EXISTE` | el producto, la venta, el movimiento, el gasto o la categoría no existe |
  | `SIN_STOCK` | se quiere vender, sacar o descontar más de lo que hay |
  | `NO_ES_FIADO` | se quiere cobrar (o deshacer el cobro de) una venta que no es fiada |
  | `ANULADA` | lo mismo sobre una venta anulada |
  | `SIN_ESPACIO` | el almacenamiento está lleno |
  | `SIN_ABRIR` | (Android) no se pudo abrir la base de datos del celular; no se muestran datos viejos en su lugar |
  | `SIN_DATOS` | (Android) los datos ya estaban en SQLite y la base llega vacía (archivo dañado). La pantalla ofrece la copia anterior, con su fecha, o empezar de nuevo |
  | `SIN_GUARDAR` | (Android) la base de datos no pudo guardar; no queda nada a medias |
  | `SIN_DEMO` | no hay datos de demostración que restaurar |
  | `VERSION_FUTURA` | los datos son de una versión más nueva de la app |
  | `SIN_MIGRACION` | falta un paso de migración (error de programación) |
  | `ESTADO_INVALIDO` | se pasó a `migrar()` algo que no es un estado |
  | `SIN_ALMACEN` | no hay `localStorage` ni almacén inyectado |

### Al abrir los datos

La capa de datos hace lo que antes hacía `app.js` al cargar:

- En datos de demostración sin `ownerName`, pone `"Rosa"`.
- Renueva la foto (`img`) de los productos con `sku` según `catalogo.js`; si ya no está en el catálogo, la quita.
  No toca las fotos tomadas con la cámara (`data:`). Sin catálogo cargado no cambia nada.
- Una demo antigua (`demo` menor a 3, o sin marca y con "Gaseosa amarilla 500 ml") se reemplaza por la demo actual,
  guardando antes el original en `caserito_v1_respaldo_demo`. Si no hay espacio para la copia, se conserva lo que había.

Nada más cambia al leer: cantidades, totales, costos y stock quedan como estaban.

### SQLite (app Android)

`src/data/sqlite.js` usa el plugin `@capacitor-community/sqlite`. Cada operación de la API escribe solo lo que cambió, en **una transacción**: se guarda todo o nada.

| Tabla | Contenido |
|---|---|
| `ajustes` | clave y valor (nombre de la bodega, vista…). La fila `_lista` dice que la migración terminó y se comprobó |
| `productos` | uno por fila, también los quitados (`eliminado_en`, `eliminado_pos`) |
| `fotos` | fotos tomadas con la cámara, aparte para que guardar una venta no las reescriba |
| `ventas`, `venta_items` | precio y costo congelados |
| `movimientos`, `gastos` | también los deshechos y anulados |
| `stock_cambios` | cada cambio de stock con su origen, incluido el stock inicial. La suma por producto es su stock |

El dinero va en céntimos. Un campo que la app no conoce, o un número raro de datos antiguos, se conserva tal cual en la columna `extra`.

**Paso de `localStorage` a SQLite**, la primera vez que se abre la app actualizada:

1. se copia todo a SQLite;
2. se vuelve a leer y se compara con el original;
3. solo si es idéntico se marca como terminado (`_lista` en SQLite y `caserito_sqlite`, con la fecha, en `localStorage`).

Si algo falla antes de terminar, la app sigue con `localStorage` y lo intenta la próxima vez. Si ya se había terminado y SQLite no abre,
da `SIN_ABRIR` en vez de mostrar datos viejos. La copia anterior queda en `caserito_v1` como respaldo hasta «Empezar desde cero» o «Restaurar demo».

Si ya se había terminado y la base llega **vacía**, da `SIN_DATOS`: nunca se usa la copia vieja sin que el vendedor lo acepte
(`CaseritoDatos.copiaAnterior()` dice de qué fecha es y `soltarSQLite()` permite volver a empezar desde ella).

Al borrar, SQLite sobrescribe lo borrado (`secure_delete`), para que no queden nombres de clientes en el archivo.

### Migraciones

Al cargar, si los datos tienen una `version` menor a la actual, la capa de datos:
1. guarda el JSON original tal cual en `caserito_v1_respaldo_v<versión anterior>`;
2. aplica los pasos de migración en orden y guarda el resultado.

Si no cabe completa, se guarda sin las fotos de cámara; si tampoco cabe, se sigue sin copia: **una copia nunca impide guardar una venta**. Si después falta espacio, se sueltan las copias `_respaldo_` para poder guardar. «Empezar desde cero» y «Restaurar demo» borran también todas las copias (tienen nombres de clientes).

Si el JSON está dañado o no es un objeto de estado, se guarda aparte en `caserito_v1_corrupto_<ts>` y se empieza con los datos de demostración.
Si la versión es mayor a la que conoce la app, no toca nada y lanza `VERSION_FUTURA`.

| De → a | Cambio |
|---|---|
| 1 → 2 | Cada venta recibe `voided: false` (si no lo tenía). |

Las listas y campos nuevos de la fase 1 (`removedProducts`, `voidedMoves`, `voidedExpenses`, `cost`/`prevCost` en movimientos)
son opcionales y no suben la versión: la app actual los ignora y los conserva al guardar.

Estas mismas funciones serán las **herramientas del agente de IA** (ver `docs/flujo-de-trabajo.md`).

Pruebas: `node --test "tests/datos/*.test.js"` (Node 20 o más, sin dependencias).
