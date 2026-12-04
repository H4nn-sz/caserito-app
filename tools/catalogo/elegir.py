"""Elige qué presentaciones entran al catálogo de la app y calcula precio y costo sugeridos.

Entrada: docs/catalogo/gaseosas-peru.json  (sale de agrupar.py)
Salida:  tools/catalogo/catalogo-app.json  (lo usan fotos.py y escribir_js.py)

Reglas (documentadas en docs/catalogo/README.md):
- Entra solo una gaseosa que aparece en 2 o más tiendas.
- Precio sugerido = precio más bajo de una unidad en supermercado.
  Si solo se vende en paquete, = costo por unidad en el paquete × 1.25.
  Se redondea a 10 céntimos.
- Costo = precio por unidad en el paquete más barato (Makro u otro), si es menor al precio.
  Si no hay paquete, o el paquete sale más caro, costo = 80 % del precio y se marca como estimado.
"""
import json, os, re, unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(os.path.dirname(AQUI))
P = json.load(open(os.path.join(RAIZ, 'docs', 'catalogo', 'gaseosas-peru.json'), encoding='utf-8'))

# Orden de marcas en la app: primero las que más se ven en bodegas.
ORDEN = ['Inca Kola', 'Coca-Cola', 'Sprite', 'Fanta', 'Pepsi', '7Up', 'Guaraná', 'Concordia', 'Crush',
         'Kola Real', 'Big Cola', 'Oro', 'Kola Escocesa', 'Hey Fit', 'Schweppes', 'Evervess',
         'Canada Dry', 'Dr Pepper', 'Sunkist']

# SKUs que ya usaba la app (se conservan para no romper productos guardados).
SKU_PREVIO = {
    ('Inca Kola', 'clásica', 'lata', 355): 'ik-lata', ('Inca Kola', 'clásica', 'botella', 500): 'ik-500',
    ('Inca Kola', 'clásica', 'botella', 600): 'ik-600', ('Inca Kola', 'clásica', 'botella', 1000): 'ik-1l',
    ('Inca Kola', 'clásica', 'botella', 1500): 'ik-15l', ('Inca Kola', 'clásica', 'botella', 2250): 'ik-225l',
    ('Inca Kola', 'clásica', 'botella', 2500): 'ik-25l', ('Inca Kola', 'clásica', 'botella', 3000): 'ik-3l',
    ('Inca Kola', 'sin azucar', 'botella', 500): 'iksa-500', ('Inca Kola', 'sin azucar', 'botella', 600): 'iksa-600',
    ('Inca Kola', 'sin azucar', 'botella', 1000): 'iksa-1l', ('Inca Kola', 'sin azucar', 'botella', 1500): 'iksa-15l',
    ('Inca Kola', 'sin azucar', 'botella', 2250): 'iksa-225l',
    ('Coca-Cola', 'clásica', 'lata', 355): 'cc-lata', ('Coca-Cola', 'clásica', 'botella', 500): 'cc-500',
    ('Coca-Cola', 'clásica', 'botella', 600): 'cc-600', ('Coca-Cola', 'clásica', 'botella', 1000): 'cc-1l',
    ('Coca-Cola', 'clásica', 'botella', 1500): 'cc-15l', ('Coca-Cola', 'clásica', 'botella', 2250): 'cc-225l',
    ('Coca-Cola', 'clásica', 'botella', 3000): 'cc-3l', ('Coca-Cola', 'sin azucar', 'botella', 300): 'ccsa-300',
    ('Coca-Cola', 'sin azucar', 'botella', 500): 'ccsa-500', ('Coca-Cola', 'sin azucar', 'botella', 1500): 'ccsa-15l',
    ('Sprite', 'clásica', 'botella', 500): 'sp-500', ('Sprite', 'clásica', 'botella', 3000): 'sp-3l',
    ('Pepsi', 'clásica', 'lata', 355): 'pp-lata', ('Pepsi', 'clásica', 'botella', 1500): 'pp-15l',
    ('Pepsi', 'clásica', 'botella', 3000): 'pp-3l', ('7Up', 'clásica', 'botella', 3000): '7up-3l',
    ('Fanta', 'kola inglesa', 'botella', 500): 'fk-500', ('Guaraná', 'clásica', 'botella', 450): 'gb-450',
    ('Big Cola', 'clásica', 'botella', 400): 'big-400',
}
# Fotos de Inca Kola ya recortadas a mano (se reutilizan).
FOTO_PREVIA = {
    'ik-lata': 'inca-kola-lata-355', 'ik-500': 'inca-kola-500', 'ik-600': 'inca-kola-600', 'ik-1l': 'inca-kola-1l',
    'ik-15l': 'inca-kola-1-5l', 'ik-225l': 'inca-kola-2-25l', 'ik-25l': 'inca-kola-2-5l', 'ik-3l': 'inca-kola-3l',
    'iksa-500': 'inca-kola-sin-azucar-500', 'iksa-600': 'inca-kola-sin-azucar-600', 'iksa-1l': 'inca-kola-sin-azucar-1l',
    'iksa-15l': 'inca-kola-sin-azucar-1-5l', 'iksa-225l': 'inca-kola-sin-azucar-2-25l',
}
ACENTOS = {'azucar': 'azúcar', 'pina': 'piña', 'limon': 'limón', 'guarana': 'guaraná', 'clasica': 'clásica'}


def slug(t):
    t = ''.join(c for c in unicodedata.normalize('NFD', t) if unicodedata.category(c) != 'Mn').lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')


def tam(ml):
    if ml < 1000:
        return f'{ml} ml'
    return f'{ml / 1000:.3f}'.rstrip('0').rstrip('.') + ' L'


def bonito(linea):
    t = linea
    for a, b in ACENTOS.items():
        t = re.sub(r'\b' + a + r'\b', b, t)
    t = t.replace('tonica', 'tónica').replace('black (sin azúcar)', 'Black (sin azúcar)')
    return t[:1].upper() + t[1:]


def r10(v):
    return round(round(v * 10) / 10, 2)


def importada(g):
    # Código de barras peruano empieza con 775. En lata, cualquier otro país = importada.
    return g['envase'] == 'lata' and g['ean'] and not any(e.startswith('775') for e in g['ean'])


salida = []
for g in P:
    if g['tipo'] != 'gaseosa' or len(g['tiendas']) < 2:
        continue
    key = (g['marca'], g['linea'], g['envase'], g['ml'])
    pack = g['por_unidad_en_pack_min']
    if g['precio_min']:
        precio = r10(g['precio_min'])
    elif pack:
        precio = r10(pack * 1.25)
    else:
        continue
    if pack and pack < precio:
        costo, estimado = round(pack, 2), False
    else:
        costo, estimado = round(precio * 0.8, 2), True
    sku = SKU_PREVIO.get(key) or slug(f"{g['marca']} {'' if g['linea'] == 'clásica' else g['linea']} "
                                       f"{'' if g['envase'] == 'botella' else g['envase']} {tam(g['ml'])}")
    nombre = g['marca'] + ('' if g['linea'] == 'clásica' else ' ' + bonito(g['linea']))
    envase = {'botella': 'Botella', 'lata': 'Lata', 'vidrio': 'Vidrio'}[g['envase']]
    if importada(g):
        envase = 'Lata importada'
    # Foto: se prefiere Wong/Metro (fondo blanco), luego Plaza Vea y Makro.
    fuente = next(((t, g['img'][t]) for t in ('wong', 'metro', 'plazavea', 'makro') if t in g['img']), (None, None))
    salida.append(dict(sku=sku, brand=g['marca'], name=nombre, size=tam(g['ml']), envase=envase,
                       cost=costo, cost_estimado=estimado, price=precio, ml=g['ml'],
                       barcode=next((e for e in g['ean'] if e.startswith('775')), g['ean'][0] if g['ean'] else ''),
                       foto=FOTO_PREVIA.get(sku) or slug(f'{nombre} {"" if envase == "Botella" else envase} {tam(g["ml"])}'),
                       foto_fuente=fuente[0], foto_url=fuente[1], tiendas=g['tiendas']))

orden = {m: i for i, m in enumerate(ORDEN)}
salida.sort(key=lambda c: (orden.get(c['brand'], 99), c['brand'], c['name'], c['envase'] != 'Botella', c['ml']))
skus = [c['sku'] for c in salida]
assert len(skus) == len(set(skus)), 'SKU repetido'
json.dump(salida, open(os.path.join(AQUI, 'catalogo-app.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
marcas = list(dict.fromkeys(c['brand'] for c in salida))
print(len(salida), 'productos,', len(marcas), 'marcas:', ', '.join(marcas))
print('sin foto de tienda:', [c['sku'] for c in salida if not c['foto_url'] and c['sku'] not in FOTO_PREVIA])
print('costo estimado:', sum(c['cost_estimado'] for c in salida))
