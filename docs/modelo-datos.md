# Modelo de datos (contrato entre agentes)

Dueño: agente **datos**. Cualquier cambio a este documento va en el mismo PR que el cambio de código,
y frontend + ia deben revisarlo.

Estado actual: todo se guarda como un solo objeto JSON en `localStorage` con la clave `caserito_v1`.
Destino (fase 1): SQLite en el celular con las mismas entidades, más sincronización opcional en la nube.

## Convenciones

- Dinero: número en soles con 2 decimales (`2.5` = S/ 2.50). En SQLite se guardará como **céntimos enteros** (`250`) para evitar errores de redondeo.
- Fechas: `ts` = milisegundos Unix (`Date.now()`), hora local de Lima.
- IDs: texto único con prefijo por entidad (`p…`, `s…`, `m…`, `g…`). En la nube se usarán UUID.
- Nada se borra físicamente de ventas: anular = marcar (a partir de la fase 1, campo `voided`).

## Entidades

### Estado raíz
```js
{
  version: 1,              // sube cuando cambia el esquema (requiere migración)
  shopName: "Bodega Doña Rosa",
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
| `emoji` | string | ícono visible |
| `name` | string | "Leche evaporada tarro" |
| `cat` | string | Bebidas, Abarrotes, Panadería, Snacks, Limpieza, Cuidado, Otros |
| `cost` | number | costo unitario (último conocido) |
| `price` | number | precio de venta unitario |
| `stock` | integer | unidades actuales |
| `min` | integer | por debajo o igual → "por acabarse" |
| `barcode`? | string | *(fase 2)* código de barras |

### Venta
| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | `s…` |
| `ts` | number | momento de la venta |
| `items` | `{ pid, qty, price, cost }[]` | precio y costo **congelados** al momento de vender |
| `total` | number | suma de `qty × price` |
| `method` | `"efectivo" \| "yape" \| "plin" \| "fiado"` | |
| `customer`? | string | obligatorio si `method = "fiado"` |
| `paid`? | boolean | solo fiado: `false` = te deben |
| `voided`? | boolean | *(fase 1)* venta anulada |

Ganancia de una venta = `Σ qty × (price − cost)`.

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

- **Ganancia bruta** (periodo) = Σ ganancia de ventas no anuladas.
- **Ganancia neta** = ganancia bruta − gastos del periodo.
- **Ticket promedio** = ventas / número de ventas.
- **Días que alcanza el stock** = `stock / (unidades vendidas últimos 30 días / 30)`.
- **Pedido sugerido** = `max(min × 2 − stock, ceil(venta diaria 14d × 7) − stock, 1)`.

## API de datos (objetivo de fase 1)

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

Estas mismas funciones serán las **herramientas del agente de IA** (ver `docs/flujo-de-trabajo.md`).
