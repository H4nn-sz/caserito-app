"""Escribe catalogo.js (el catálogo que usa la app) a partir de
tools/catalogo/catalogo-app.json (gaseosas) y catalogo-aguas.json (aguas).
Un producto sin foto en img/productos/ queda sin imagen (la app muestra sus iniciales)."""
import json, os

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(os.path.dirname(AQUI))
# (archivo, categoría en la app, fecha en que se sacaron los datos de las tiendas)
SECCIONES = [('catalogo-app.json', 'Gaseosas', '03/12/2026'), ('catalogo-aguas.json', 'Aguas', '23/12/2026')]
CAT = [{**c, 'cat': cat} for f, cat, _ in SECCIONES for c in json.load(open(os.path.join(AQUI, f), encoding='utf-8'))]
assert len({c['sku'] for c in CAT}) == len(CAT), 'SKU repetido entre secciones'


def js(v):
    t = json.dumps(v, ensure_ascii=False)
    return t if "'" in t else t.replace('"', "'")


filas, marca = [], None
for c in CAT:
    if c['brand'] != marca:
        if marca is not None:
            filas.append('')
        marca = c['brand']
    foto = c['foto'] + '.webp' if os.path.exists(os.path.join(RAIZ, 'img', 'productos', c['foto'] + '.webp')) else ''
    filas.append('    [' + ', '.join([js(c['sku']), js(c['brand']), js(c['name']), js(c['size']), js(c['envase']),
                                      f"{c['cost']:.2f}", f"{c['price']:.2f}", js(foto), js(c['barcode']),
                                      'true' if c['cost_estimado'] else 'false', js(','.join(c['tiendas']))]
                                     + ([] if c['cat'] == 'Gaseosas' else [js(c['cat'])])) + '],')

marcas = list(dict.fromkeys(c['brand'] for c in CAT))
fuentes = ', '.join(f'{cat} ({fecha})' for _, cat, fecha in SECCIONES)
texto = f"""/* Catálogo de gaseosas y aguas del mercado peruano.
   GENERADO por tools/catalogo/escribir_js.py — no editar a mano.
   Fuente: Plaza Vea, Wong, Metro y Makro: {fuentes}; ver docs/catalogo/README.md.
   Entra solo lo que se vende en 2 o más de esas tiendas.
   precio = precio más bajo del súper por unidad; costo = precio por unidad en paquete (Makro u otro).
   costoEstimado: true = no hay paquete con precio, el costo es el 80 % del precio. */
(function () {{
  const I = f => f ? 'img/productos/' + f : '';
  // [sku, marca, nombre, tamaño, envase, costo, precio, foto, código de barras, costoEstimado, tiendas, categoría (si falta, Gaseosas)]
  const L = [
{chr(10).join(filas)}
  ];
  window.CASERITO_CATALOGO = L.map(([sku, brand, name, size, envase, cost, price, foto, barcode, costoEstimado, tiendas, cat = 'Gaseosas']) => ({{
    sku, brand, name, size, envase, cost, price, img: I(foto), barcode, costoEstimado, tiendas: tiendas.split(','), cat,
  }}));
  window.CASERITO_MARCAS = {js(marcas)};
}})();
"""
open(os.path.join(RAIZ, 'catalogo.js'), 'w', encoding='utf-8', newline='\n').write(texto)
# Créditos de cada foto (de qué tienda salió)
NOM = {'plazavea': 'Plaza Vea', 'wong': 'Wong', 'metro': 'Metro', 'makro': 'Makro'}
cred = ['# Créditos de las fotos de productos', '',
        'GENERADO por `tools/catalogo/escribir_js.py`.', '',
        'Todas las fotos son de los catálogos en línea de supermercados del Perú, recortadas a fondo transparente '
        'con `tools/fotos/procesar.py`. **Tienen derechos de sus dueños**: se usan solo en este prototipo no comercial '
        'y se reemplazarán por fotos propias antes de usar la app con clientes (ver `docs/fotos/guia-fotos.md`). '
        'Las marcas pertenecen a sus dueños; se muestran solo para identificar el producto.', '',
        '| Archivo | Producto | Tienda de origen | Código de barras |', '|---|---|---|---|']
for c in CAT:
    if os.path.exists(os.path.join(RAIZ, 'img', 'productos', c['foto'] + '.webp')):
        cred.append(f"| {c['foto']}.webp | {c['name']} {c['size']} ({c['envase'].lower()}) | "
                    f"{NOM.get(c['foto_fuente'], 'Plaza Vea / Wong')} | {c['barcode'] or '—'} |")
sin = [f"{c['name']} {c['size']} ({c['envase'].lower()})" for c in CAT
       if not os.path.exists(os.path.join(RAIZ, 'img', 'productos', c['foto'] + '.webp'))]
if sin:
    cred += ['', '## Sin foto todavía', '', 'Solo se venden en paquete y no hay foto de una unidad sola: '] + [f'- {s}' for s in sin]
open(os.path.join(RAIZ, 'img', 'productos', 'CREDITOS.md'), 'w', encoding='utf-8', newline='\n').write('\n'.join(cred) + '\n')

con_foto = sum(os.path.exists(os.path.join(RAIZ, 'img', 'productos', c['foto'] + '.webp')) for c in CAT)
print(len(CAT), 'productos,', con_foto, 'con foto')
