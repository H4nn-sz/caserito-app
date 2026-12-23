# Catálogo de referencia — de dónde salen los productos

El catálogo de Caserito (`catalogo.js`) no se inventa: cada producto tiene que existir en tiendas del Perú.
Esta carpeta guarda la evidencia.

| Archivo | Qué es |
|---|---|
| [`gaseosas.md`](gaseosas.md) | Tabla legible de todas las gaseosas encontradas, por marca. |
| [`aguas.md`](aguas.md), [`aguas-peru.json`](aguas-peru.json) | Lo mismo, para las aguas. |
| [`gaseosas-peru.json`](gaseosas-peru.json) | Los mismos datos completos: código de barras, enlace a cada tienda, foto de cada tienda, precios. |

## Fuentes (gaseosas, 03/12/2026)

Se descargó **toda la sección Gaseosas** de cada tienda desde su catálogo público (plataforma VTEX):

| Tienda | Tipo | Productos en la sección |
|---|---|---|
| Plaza Vea | Supermercado | 211 |
| Metro | Supermercado | 165 |
| Wong | Supermercado | 135 |
| Makro | Mayorista (donde compran bodegas) | 138 |

Tottus y Mass no tienen un catálogo público que se pueda leer de la misma forma, y no se usaron.

Después de limpiar se quitaron agua sin gas, vasos y juguetes. También se corrigieron marcas mal puestas por las tiendas: por ejemplo, Plaza Vea registra la "Sprite 300 ml" con la marca Coca-Cola. Los nombres iguales se juntaron: "Zero" = "Sin Azúcar", y el mismo código de barras con otro nombre se cuenta como un solo producto.

El resultado son **209 presentaciones** (191 gaseosas): marca + sabor + envase + tamaño.
De las 191 gaseosas, **139 aparecen en 2 o más tiendas**.

## Fuentes (aguas, 23/12/2026)

La sección Aguas de las mismas tiendas: Plaza Vea 141 productos, Wong 171, Metro 129 y Makro 65. Resultado: **72 presentaciones**, de las que **65 aparecen en 2 o más tiendas** y entran a la app (San Luis, Cielo, San Mateo, San Carlos, Loa, Socosani y Andea).

- No entran el agua tónica (ya está en gaseosas), las aguas importadas ni las marcas propias de los supermercados.
- Se dejaron fuera San Luis 1 L (código 7750182001229) y San Luis 350 ml (7750182001823 y 7750182001816) porque las tiendas no coinciden en qué producto es.
- Agua Cielo de 350 ml, sin gas y alcalina, no tiene foto de una sola botella: muestra sus iniciales.
- Las fotos llevan fondo blanco (`tools/catalogo/fondo_blanco.py`).

## Lo que se encontró al comparar con el catálogo actual de la app

**Presentaciones que la app tiene y que no se venden en ninguna de las 4 tiendas:**

| En la app | Lo que sí existe |
|---|---|
| Sprite 1.5 L | Sprite 500 ml, 2.25 L y 3 L (y 300 ml en Plaza Vea) |
| Pepsi 500 ml | Pepsi 355 ml, 450 ml, 750 ml, 1 L, 1.5 L, 2 L y 3 L |
| 7Up 500 ml | 7Up 355 ml, 450 ml, 1.5 L y 3 L |
| 7Up vidrio 296 ml | Ninguna tienda vende vidrio de 7Up |

**Los precios de la app están por debajo de lo real.** Ejemplos, con el precio más bajo del súper y el costo en Makro (precio del paquete ÷ unidades):

| Producto | App (costo → precio) | Súper | Makro por unidad |
|---|---|---|---|
| Inca Kola / Coca-Cola 3 L | S/ 8.80 → S/ 10.50 | S/ 12.39 | S/ 12.20 |
| Inca Kola / Coca-Cola 1.5 L | S/ 5.00 → S/ 6.00 | S/ 7.50 | S/ 6.45 |
| Inca Kola / Coca-Cola 600 ml | S/ 2.30 → S/ 3.00 | S/ 3.80 | S/ 3.00 |
| Pepsi 3 L | S/ 6.50 → S/ 8.00 | S/ 7.90 | S/ 7.13 |

**Las latas de Inca Kola, Coca-Cola, Sprite y Fanta que venden los supermercados son importadas.** Las de 355 ml traen códigos de barras `049000…` o `067000…` (EE.UU.), y las de 350 ml traen `780…` (Chile). Cuestan entre S/ 6.50 y S/ 6.90; la app las tiene a S/ 3.00.
Ninguna de las 4 tiendas vende lata peruana (`775…`) de esas marcas. Sí hay lata peruana de Big Cola, Oro y Hey Fit (S/ 2.90 – S/ 3.50).

**Vidrio:** solo aparece **Inca Kola y Coca-Cola de 300 ml en vidrio** (normal y sin azúcar), en cajas de 12 en Makro.
No hay vidrio de 625 ml ni de 1 L, ni botellas retornables. Esas se venden por distribuidor directo a bodegas, no en supermercados. Para incluirlas hace falta otra fuente: foto propia, la lista de precios del distribuidor o la app de pedidos de la embotelladora.

## Cómo se arma el catálogo de la app (`catalogo.js`)

`catalogo.js` se genera con `tools/catalogo/elegir.py` y `tools/catalogo/escribir_js.py`. **No se edita a mano.**

| Regla | Detalle |
|---|---|
| Qué entra | Solo productos que aparecen en **2 o más** de las 4 tiendas. Hoy son 139 gaseosas y 65 aguas. |
| Precio sugerido | El precio más bajo de **una unidad** en supermercado, redondeado a 10 céntimos. Si solo se vende en paquete: costo por unidad × 1.25. |
| Costo | El precio por unidad del **paquete** más barato (casi siempre Makro), si sale menor que el precio. Si no hay paquete, o el paquete sale más caro, se usa el 80 % del precio y el producto queda marcado `costoEstimado: true`. |
| Envase | "Lata importada" cuando el código de barras de la lata no es peruano (no empieza con `775`). |
| Fotos | Se usa la foto de la tienda, en este orden: Wong, Metro, Plaza Vea, Makro. Se quita el cartel del costado y el fondo (`tools/catalogo/fotos.py` + `tools/fotos/procesar.py`). Sin foto de una unidad sola, el producto muestra sus iniciales. |
| Orden de marcas | Primero las que más se ven en bodegas (Inca Kola, Coca-Cola, Sprite, Fanta, Pepsi, 7Up…), después las demás. |

El precio de supermercado **no es** el precio de bodega: es la referencia más confiable que hay en línea. Cada bodeguero ajusta su precio en la app.

## Cómo volver a sacar los datos

```bash
mkdir datos && cd datos
python ../tools/catalogo/descargar.py      # baja la sección Gaseosas de las 4 tiendas (≈1 min)
python ../tools/catalogo/normalizar.py     # una fila por producto: marca, ml, unidades, envase, precio
python ../tools/catalogo/agrupar.py -v     # junta por marca + sabor + envase + tamaño
python ../tools/catalogo/resumen.py ../docs/catalogo/gaseosas.md
cp presentaciones.json ../docs/catalogo/gaseosas-peru.json
cd ..
python tools/catalogo/elegir.py            # qué entra a la app, con precio y costo
python tools/catalogo/fotos.py fotos-originales/tiendas   # baja solo las fotos que faltan
python tools/fotos/procesar.py --entrada fotos-originales/tiendas --sin-bordes-suaves
python tools/catalogo/escribir_js.py       # escribe catalogo.js e img/productos/CREDITOS.md
```

Para las aguas:

```bash
mkdir datos && cd datos
python ../tools/catalogo/descargar.py aguas
python ../tools/catalogo/normalizar.py
python ../tools/catalogo/aguas.py          # agrupa, elige y escribe docs/catalogo/aguas*
cd ..
python tools/catalogo/fotos.py fotos-originales/aguas
python tools/catalogo/fondo_blanco.py fotos-originales/aguas
python tools/catalogo/escribir_js.py
```

Los datos se leen solo con la librería estándar de Python; las fotos necesitan Pillow. Los precios cambian cada semana: la fecha de extracción va en `gaseosas.md`.

## Sobre las fotos

Cada presentación trae en el JSON la foto de cada tienda (`img`). Son fotos de esas tiendas: sirven para el prototipo, que no es comercial.
Antes de usar la app con clientes hay que reemplazarlas por fotos propias. La guía está en [`docs/fotos/guia-fotos.md`](../fotos/guia-fotos.md).
