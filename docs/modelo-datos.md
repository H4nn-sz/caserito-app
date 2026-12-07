# Modelo de datos (contrato entre agentes)

Dueño: agente **datos**. Cualquier cambio a este documento va en el mismo PR que el cambio de código,
y frontend + ia deben revisarlo.

Estado actual: todo se guarda como un solo objeto JSON en `localStorage` con la clave `caserito_v1`,
siempre a través de la API de `src/data/datos.js` (ver abajo).
Destino (fase 1): SQLite en el celular con las mismas entidades, más sincronización opcional en la nube.

## Convenciones

- Dinero: número en soles con 2 decimales (`2.5` = S/ 2.50). En SQLite se guardará como **céntimos enteros** (`250`) para evitar errores de redondeo.
- Fechas: `ts` = milisegundos Unix (`Date.now()`), hora local de Lima.
- IDs: texto único con prefijo por entidad (`p…`, `s…`, `m…`, `g…`). En la nube se usarán UUID.
- Nada se borra físicamente de ventas: anular = marcar con `voided: true`.

## Entidades

### Estado raíz
```js
{
  version: 2,              // sube cuando cambia el esquema (requiere migración)
  demo?: 3,                // solo en datos de demostración: qué versión de la demo generó data.js (3 = gaseosas verificadas en tiendas)
  shopName: "Bodega Doña Rosa",
  ownerName?: "Rosa",      // cómo se llama la persona: el saludo y el asistente le hablan por su nombre
  mode: "simple" | "completo",
  products: Producto[],
  sales: Venta[],
  moves: Movimiento[],
  expenses: Gasto[]
}
```

### Producto
| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | `p…` |
| `emoji`? | string | ícono visible si no hay foto |
| `name` | string | "Leche evaporada tarro" |
| `cat` | string | Bebidas, Abarrotes, Panadería, Snacks, Limpieza, Cuidado, Otros |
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

El agente **datos** expone estas funciones en `src/data/`. Frontend e IA usan **solo estas**, nunca leen el almacenamiento directo:

```js
listarProductos({ categoria?, soloStockBajo? }) → Producto[]
guardarProducto(producto) → Producto
registrarVenta({ items, method, customer? }) → Venta      // descuenta stock
anularVenta(id) → void                                     // devuelve stock
registrarMovimiento({ pid, type, qty, note, cost? }) → Movimiento
registrarGasto({ concept, amount }) → Gasto
cobrarFiado(ventaId) → void
resumen({ desde, hasta }) → { total, cost, profit, count, avg, gastos }
estadisticasProductos({ desde, hasta }) → { producto, qty, total, profit }[]
stockBajo() → Producto[]
fiadosPendientes() → Venta[]
```

Cómo usarla:

```js
// Navegador (después de data.js):  <script src="src/data/datos.js"></script>
const datos = CaseritoDatos.crearDatos();          // usa localStorage y CASERITO_DEMO si no hay datos
// Node / pruebas:
const { crearDatos } = require('./src/data/datos.js');
const datos = crearDatos({ storage, semilla, ahora }); // almacén, estado inicial y reloj inyectables
```

Reglas de la API:

- Todo lo que devuelve es **copia**: cambiar el objeto devuelto no cambia los datos guardados.
- `items` de `registrarVenta` es `{ pid, qty }[]`; precio y costo los pone la capa de datos desde el producto.
  Líneas repetidas del mismo producto se juntan.
- `guardarProducto` sin `id` crea; con `id` actualiza solo los campos enviados.
- `anularVenta` y `cobrarFiado` repetidos no hacen nada (no devuelven stock dos veces).
- `registrarMovimiento` con `cost` solo se acepta en entradas (`type: "in"`) y actualiza el costo del producto.
- `resumen` y `estadisticasProductos` ignoran ventas anuladas; `fiadosPendientes` también.
- Los parámetros opcionales aceptan `undefined` o `null`. En un periodo, `desde`/`hasta` deben ser números (ms Unix);
  cualquier otra cosa da `DATO_INVALIDO` (nunca un resumen en cero sin aviso).
- Montos de dinero: número ≥ 0 y menor a S/ 10 000 000.
- Si no se puede guardar (almacén lleno), la operación falla con `SIN_ESPACIO` y **no queda nada a medias**.
- Antes de usar los datos se vuelve a leer la clave si cambió (otra pestaña u otra instancia), para no pisar cambios ajenos.
  Aun así, **nadie más debe escribir `caserito_v1`**: mientras `app.js` guarde por su cuenta (hasta el issue #5),
  no se deben usar las dos cosas a la vez sobre los mismos datos.
- Los errores se lanzan como `Error` con `name = "ErrorDatos"`, un `codigo` y un `message` en español listo para mostrar:

  | `codigo` | Cuándo |
  |---|---|
  | `DATO_INVALIDO` | faltan datos o tienen un formato incorrecto |
  | `NO_EXISTE` | el producto o la venta no existe |
  | `SIN_STOCK` | se quiere vender o sacar más de lo que hay |
  | `NO_ES_FIADO` | se quiere cobrar como fiado una venta que no lo es |
  | `ANULADA` | se quiere cobrar una venta anulada |
  | `SIN_ESPACIO` | el almacenamiento está lleno |
  | `VERSION_FUTURA` | los datos son de una versión más nueva de la app |
  | `SIN_MIGRACION` | falta un paso de migración (error de programación) |
  | `ESTADO_INVALIDO` | se pasó a `migrar()` algo que no es un estado |
  | `SIN_ALMACEN` | no hay `localStorage` ni almacén inyectado |

### Migraciones

Al cargar, si los datos tienen una `version` menor a la actual, la capa de datos:
1. guarda el JSON original tal cual en `caserito_v1_respaldo_v<versión anterior>`;
2. aplica los pasos de migración en orden y guarda el resultado.

Si el JSON está dañado o no es un objeto de estado, se guarda aparte en `caserito_v1_corrupto_<ts>` y se empieza con los datos de demostración.
Si la versión es mayor a la que conoce la app, no toca nada y lanza `VERSION_FUTURA`.

| De → a | Cambio |
|---|---|
| 1 → 2 | Cada venta recibe `voided: false` (si no lo tenía). |

Estas mismas funciones serán las **herramientas del agente de IA** (ver `docs/flujo-de-trabajo.md`).

Pruebas: `node --test "tests/datos/*.test.js"` (Node 20 o más, sin dependencias).
