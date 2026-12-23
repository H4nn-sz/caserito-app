"""Catálogo de aguas: agrupa la sección Aguas de las 4 tiendas y elige qué entra a la app.

Entrada: filas.json en la carpeta actual (descargar.py aguas → normalizar.py)
Salida:  docs/catalogo/aguas-peru.json, docs/catalogo/aguas.md y tools/catalogo/catalogo-aguas.json

Reglas (documentadas en docs/catalogo/README.md): las mismas de las gaseosas, y además
- solo marcas de agua que se encuentran en bodegas; fuera las importadas y las marcas propias de supermercado;
- el agua tónica no entra: ya está en gaseosas (Evervess, Schweppes, Britvic, Canada Dry);
- un código de barras vale solo si es EAN-13 correcto (o corto de 8) y no es un código interno de tienda (empieza con 2).
"""
import collections, datetime, json, os, re, unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(os.path.dirname(AQUI))
FILAS = json.load(open('filas.json', encoding='utf-8'))
MARCAS = ['San Luis', 'Cielo', 'San Mateo', 'San Carlos', 'Loa', 'Socosani', 'Andea']   # orden en la app
SABORES = [('lima limon', 'Lima limón'), ('frutos rojos', 'Frutos rojos'), ('limon', 'Limón'), ('lima', 'Lima'), ('manzana', 'Manzana'),
           ('maracuya', 'Maracuyá'), ('naranja', 'Naranja'), ('arandano', 'Arándano'), ('pina', 'Piña'), ('granadilla', 'Granadilla'),
           ('mandarina', 'Mandarina'), ('pera', 'Pera')]
# Mismo nombre y tamaño que otro producto, pero otro código y otro precio: las tiendas no dicen en qué se diferencian.
DUDOSOS = {'7750182001229': 'San Luis sin gas 1 L (S/ 2.90): convive con otro San Luis de 1 L más barato (7750182005685)',
           '7750182001823': 'San Luis sin gas 350 ml (paquete de 6 a S/ 16.90): sale más cara que la de 750 ml y las tiendas no dicen por qué',
           '7750182001816': 'San Luis con gas 350 ml (paquete de 6 a S/ 16.90): lo mismo'}


def s(t):
    return ''.join(c for c in unicodedata.normalize('NFD', t) if unicodedata.category(c) != 'Mn').lower().replace('\xa0', ' ')


def slug(t):
    return re.sub(r'[^a-z0-9]+', '-', s(t)).strip('-')


def tam(ml):
    return f'{ml} ml' if ml < 1000 else f'{ml / 1000:.3f}'.rstrip('0').rstrip('.') + ' L'


def codigo_valido(e):
    if not e.isdigit() or len(e) not in (8, 13) or e.startswith('2'):
        return False
    suma = sum(int(d) * (3 if i % 2 == 0 else 1) for i, d in enumerate(reversed(e[:-1])))
    return (10 - suma % 10) % 10 == int(e[-1])


def r10(v):
    return int(v * 10 + 0.5 + 1e-9) / 10      # la mitad, hacia arriba: 0.65 → 0.70


grupos, dudas = {}, []
for x in FILAS:
    n = s(x['nombre'])
    marca = next((m for m in MARCAS if re.search(r'\b' + s(m) + r'\b', n)), None)
    if not marca or not x['ml'] or x['mixto'] or not x['precio'] or 'tonica' in n or 'mix ' in n or 'surtida' in n:
        continue
    if x['ean'] in DUDOSOS:
        dudas.append(x['nombre'])
        continue
    sabor = next((v for k, v in SABORES if re.search(r'\b' + k + r'\b', n)), None)
    con_gas = bool(re.search(r'\bcon gas\b|gasificada', n))
    if sabor:
        tipo = 'Sabor ' + sabor          # las tiendas no coinciden en si algunas llevan gas: no se afirma
    elif 'alcalina' in n:
        tipo = 'Alcalina'
    else:
        tipo = 'Con gas' if con_gas else 'Sin gas'
    envase = ('Bidón' if x['ml'] == 7000 else 'Caja' if x['ml'] >= 18000 else 'Lata' if 'lata' in n else 'Botella')
    g = grupos.setdefault((marca, tipo, envase, x['ml']), dict(marca=marca, tipo=tipo, envase=envase, ml=x['ml'], unidad={}, pack={},
                                                               ean=collections.defaultdict(set), img={}, nombres=set(), links={}))
    if 'vidrio' in n:
        g['envase'] = 'Vidrio'
    if x['pack']:
        if x['unidades'] > 1:
            pu = round(x['precio'] / x['unidades'], 2)
            if x['tienda'] not in g['pack'] or pu < g['pack'][x['tienda']]['por_unidad']:
                g['pack'][x['tienda']] = dict(unidades=x['unidades'], precio=x['precio'], por_unidad=pu, nombre=x['nombre'])
    else:
        g['unidad'][x['tienda']] = min(x['precio'], g['unidad'].get(x['tienda'], 1e9))
        if x['img']:
            g['img'].setdefault(x['tienda'], x['img'])
        if codigo_valido(x['ean']):
            g['ean'][x['ean']].add(x['tienda'])
    g['nombres'].add(x['nombre'])
    g['links'].setdefault(x['tienda'], x['link'])

todas, app = [], []
for g in sorted(grupos.values(), key=lambda g: (MARCAS.index(g['marca']), g['tipo'].startswith('Sabor'), g['tipo'] != 'Sin gas', g['tipo'], g['ml'])):
    tiendas = sorted(set(g['unidad']) | set(g['pack']))
    # primero el código que más tiendas usan; entre iguales, el peruano largo (775…)
    eans = sorted(g['ean'], key=lambda e: (-len(g['ean'][e]), not (len(e) == 13 and e.startswith('775')), e))
    precios = sorted(g['unidad'].values())
    pack = min((v['por_unidad'] for v in g['pack'].values()), default=None)
    todas.append(dict(marca=g['marca'], tipo=g['tipo'], envase=g['envase'], ml=g['ml'], unidad=g['unidad'], pack=g['pack'], ean=eans, img=g['img'],
                      nombres=sorted(g['nombres']), links=g['links'], precio_min=precios[0] if precios else None,
                      precio_max=precios[-1] if precios else None, por_unidad_en_pack_min=pack, tiendas=tiendas))
    if len(tiendas) < 2:
        continue
    precio = r10(precios[0]) if precios else r10(pack * 1.25)
    costo, estimado = (pack, False) if pack and pack < precio else (round(precio * 0.8, 2), True)
    nombre = f"{g['marca']} {g['tipo'][:1].lower() + g['tipo'][1:]}"
    base = slug(f"agua {nombre} {'' if g['envase'] == 'Botella' else g['envase']} {tam(g['ml'])}")
    fuente = next(((t, g['img'][t]) for t in ('wong', 'metro', 'plazavea', 'makro') if t in g['img']), (None, None))
    app.append(dict(sku=base, brand=g['marca'], name='Agua ' + nombre, size=tam(g['ml']), envase=g['envase'], cost=costo, cost_estimado=estimado,
                    price=precio, ml=g['ml'], barcode=eans[0] if eans else '', foto=base, foto_fuente=fuente[0], foto_url=fuente[1],
                    tiendas=tiendas, cat='Aguas'))

assert len({c['sku'] for c in app}) == len(app), 'SKU repetido'
cods = [c['barcode'] for c in app if c['barcode']]
assert len(set(cods)) == len(cods), 'código de barras repetido'
hoy = datetime.date.today().strftime('%d/%m/%Y')
json.dump(todas, open(os.path.join(RAIZ, 'docs', 'catalogo', 'aguas-peru.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(app, open(os.path.join(AQUI, 'catalogo-aguas.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
sol = lambda v: f'S/ {v:.2f}' if v is not None else '—'
NOM = {'plazavea': 'Plaza Vea', 'wong': 'Wong', 'metro': 'Metro', 'makro': 'Makro'}
md = ['# Aguas encontradas en tiendas del Perú', '', f'GENERADO por `tools/catalogo/aguas.py` el {hoy}. Fuente: sección Aguas de Plaza Vea, Wong, Metro y Makro.', '',
      f'**{len(todas)} presentaciones; {len(app)} aparecen en 2 o más tiendas y entran a la app.**', '',
      '| Marca | Tipo | Envase | Tamaño | Tiendas | Precio en súper | Por unidad en paquete | Código | En la app |', '|---|---|---|---|---|---|---|---|---|']
for g in todas:
    rango = sol(g['precio_min']) + (f" – {sol(g['precio_max'])}" if g['precio_max'] != g['precio_min'] else '')
    md.append(f"| {g['marca']} | {g['tipo']} | {g['envase']} | {tam(g['ml'])} | {', '.join(NOM[t] for t in g['tiendas'])} | {rango} | "
              f"{sol(g['por_unidad_en_pack_min'])} | {g['ean'][0] if g['ean'] else '—'} | {'sí' if len(g['tiendas']) > 1 else 'no'} |")
md += ['', '## Fuera por duda', ''] + [f'- `{k}`: {v}.' for k, v in DUDOSOS.items()]
open(os.path.join(RAIZ, 'docs', 'catalogo', 'aguas.md'), 'w', encoding='utf-8').write('\n'.join(md) + '\n')
print(len(todas), 'presentaciones;', len(app), 'a la app | fuera por duda:', dudas)
for c in app:
    print(f"{c['name']:<34}{c['size']:>8} {c['envase']:<8} costo {c['cost']:.2f}{'*' if c['cost_estimado'] else ' '} precio {c['price']:.2f} {c['barcode']:<14}{','.join(c['tiendas'])}")
