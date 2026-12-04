"""Agrupa los productos de la sección Gaseosas en presentaciones únicas
(marca + línea/sabor + envase + tamaño) y junta la evidencia de cada tienda."""
import json, re, unicodedata, sys

def s(t):
    t = ''.join(c for c in unicodedata.normalize('NFD', t) if unicodedata.category(c) != 'Mn')
    return t.lower().replace('\xa0', ' ')

FILAS = json.load(open('filas.json', encoding='utf-8'))

NO_GASEOSA = ['agua sin gas', 'agua con gas', 'vaso de vidrio', 'villa navidad', 'multisabor']

# (texto a buscar en el nombre, marca). Orden: primero las marcas chicas que
# llevan en su nombre el sabor de otra (ej. "Guaraná KR", "Cuisine & Co Guaraná").
MARCAS = [
    ('cuisine', 'Cuisine & Co'), ("bell's", "Bell's"), ('mein', 'Mein'), ('poppi', 'Poppi'),
    ('hula', 'Hula'), ('holy', 'Holy Pop'), ('hey fit', 'Hey Fit'), ('antarctica', 'Guaraná Antarctica'),
    ('kola real', 'Kola Real'), ('kolita', 'Kola Real'), (' kr ', 'Kola Real'),
    ('big cola', 'Big Cola'), ('big kola', 'Big Cola'),
    ('sabor de oro', 'Oro'), ('oro kola', 'Oro'), ('gaseosa oro', 'Oro'),
    ('triple kola', 'Triple Kola'), (' viva ', 'Viva'), ('cassinelli', 'Cassinelli'), ('cool fresh', 'Cool'),
    ('kola escocesa', 'Kola Escocesa'), ('evervess', 'Evervess'), ('schweppes', 'Schweppes'),
    ('canada dry', 'Canada Dry'), ('dr pepper', 'Dr Pepper'), ('sunkist', 'Sunkist'),
    ('frescolita', 'Frescolita'), ('malta polar', 'Maltín Polar'), ('malta caracas', 'Malta Caracas'),
    ('gloria', 'Gloria'), ('frizz', 'Frizz'), ('britvic', 'Britvic'), ('mr perkins', 'Mr Perkins'),
    ('fever tree', 'Fever-Tree'), ('blitz', 'Blitz'), ('energina', 'Energina'), ('gaseosa black', 'Black'),
    ('inca kola', 'Inca Kola'), ('coca cola', 'Coca-Cola'), ('coca-cola', 'Coca-Cola'),
    ('sprite', 'Sprite'), ('kola inglesa', 'Fanta'), ('fanta', 'Fanta'),
    ('seven up', '7Up'), ('7 up', '7Up'), ('7up', '7Up'), ('pepsi', 'Pepsi'), ('crush', 'Crush'),
    ('concordia', 'Concordia'), ('guaran', 'Guaraná'),
]
ALIAS = {
    'Inca Kola': ['inca kola'], 'Coca-Cola': ['coca cola', 'coca-cola'], 'Sprite': ['sprite'],
    'Fanta': ['fanta'], '7Up': ['seven up', '7 ?up'], 'Pepsi': ['pepsi'], 'Crush': ['crush'],
    'Concordia': ['concordia'], 'Guaraná': ['guaranita', 'guarana'], 'Kola Real': ['kola real', 'kr'],
    'Big Cola': ['big cola', 'big kola'], 'Oro': ['sabor de oro', 'oro kola', 'oro'],
    'Triple Kola': ['triple kola'], 'Viva': ['viva backus', 'viva'], 'Cassinelli': ['cassinelli'],
    'Cool': ['cool fresh'], 'Kola Escocesa': ['kola escocesa'], 'Evervess': ['evervess'],
    'Schweppes': ['schweppes'], 'Canada Dry': ['canada dry'], 'Dr Pepper': [r'dr\.? pepper'],
    'Sunkist': ['sunkist'], 'Frescolita': ['frescolita'], 'Hey Fit': ['hey fit'], 'Mein': ['mein'],
    'Poppi': ['poppi'], 'Hula': ['hula'], 'Holy Pop': ['holy ?pop'], 'Cuisine & Co': ['cuisine & co', 'cuisine'],
    "Bell's": ["bell's"], 'Guaraná Antarctica': ['guarana', 'antarctica'], 'Maltín Polar': ['malta polar'],
    'Malta Caracas': ['malta caracas'], 'Gloria': ['gloria'], 'Frizz': ['frizz'], 'Black': ['black'],
    'Energina': ['energina'], 'Britvic': ['britvic'], 'Mr Perkins': ['mr perkins'],
    'Fever-Tree': ['fever tree'], 'Blitz': ['blitz'],
}
RUIDO = (r'\b(pack|two|tripack|sixpack|\d*pack|paquetes?|caja|botellas?|latas?|vidrio|vidiro|pet|'
         r'no retornable|gaseosas?|gaeosa|bebida|gasificada|aromatizada|con gas|carbonatada|soda|'
         r'prebiotica|saludables?|personal|familiar|sabor(es)?|original|regular|clasica|c/u|un|unid|'
         r'unidades|de|a|x|y lima|lemon lime|azu|\d+)\b')
TRAD = {'orange': 'naranja', 'grape': 'uva', 'strawberry': 'fresa', 'zero': 'sin azucar',
        'cero azucar': 'sin azucar', 'sin azucar sin azucar': 'sin azucar'}
TIPO = {'Maltín Polar': 'malta', 'Malta Caracas': 'malta', 'Gloria': 'otra bebida', 'Frizz': 'otra bebida',
        'Mein': 'soda saludable', 'Poppi': 'soda saludable', 'Hula': 'soda saludable', 'Holy Pop': 'soda saludable'}


def marca_de(nombre):
    t = ' ' + s(nombre) + ' '
    for k, v in MARCAS:
        if k in t:
            return v
    return None


def linea_de(nombre, m):
    t = s(nombre)
    t = re.sub(r'\d+(?:[.,]\d+)?\s*(ml|l|lt|lts|litros?)\b', ' ', t)
    for a in ALIAS.get(m, []):
        t = re.sub(r'\b' + a + r'\b', ' ', t)
    t = re.sub(r'c/u|\b\d+\s*(un|unid|unidades)\b|\btwo ?pack\b|\b\d*pack\b', ' ', t)
    t = re.sub(r'[-:+&,/]', ' ', t)
    t = re.sub(RUIDO, ' ', t)
    t = re.sub(r'\s+', ' ', t).strip()
    for a, b in TRAD.items():
        t = re.sub(r'\b' + a + r'\b', b, t)
    t = re.sub(r'\btwopack\b', ' ', t); t = re.sub(r'\bazucar azucar\b', 'azucar', t); t = re.sub(r'\b(sin azucar)( sin azucar)+\b', r'\1', t); t = re.sub(r'\s+', ' ', t).strip()
    if m in ('Sprite', '7Up'):
        t = t.replace('lima limon', '').strip()
    if m == 'Pepsi':
        t = 'black (sin azucar)' if 'black' in t else ('' if t == 'cola' else t)
    if m == 'Kola Real' and t == 'kolita':
        t = ''
    if m == 'Schweppes' and t == 'ginger ale citrus':
        t = 'citrus'
    if m in ('Fanta', 'Crush') and not t:
        t = 'naranja'
    if m == 'Guaraná Antarctica':
        t = ''
    return t or 'clásica'


grupos = {}
fuera = []
for x in FILAS:
    ln = s(x['nombre'])
    if any(e in ln for e in NO_GASEOSA) or not x['ml'] or x.get('mixto'):
        continue
    m = marca_de(x['nombre'])
    if not m:
        fuera.append(x['nombre'])
        continue
    li = linea_de(x['nombre'], m)
    key = (m, li, x['envase'], x['ml'])
    g = grupos.setdefault(key, dict(marca=m, linea=li, envase=x['envase'], ml=x['ml'],
                                    tipo=TIPO.get(m, 'gaseosa'), unidad={}, pack={}, ean=set(),
                                    img={}, nombres=set(), links={}))
    if x['pack']:
        if x['unidades'] > 1 and x['precio']:
            g['pack'][x['tienda']] = dict(unidades=x['unidades'], precio=x['precio'],
                                          por_unidad=round(x['precio'] / x['unidades'], 2), nombre=x['nombre'])
    else:
        if x['precio']:
            g['unidad'][x['tienda']] = x['precio']
        if x['img']:
            g['img'][x['tienda']] = x['img']
        if x['ean'] and len(x['ean']) in (8, 11, 12, 13):
            g['ean'].add(x['ean'])
    g['nombres'].add(x['nombre'])
    g['links'].setdefault(x['tienda'], x['link'])

# Fusiona grupos de la misma marca/envase/tamaño que comparten código de barras.
gs = list(grupos.values())
i = 0
while i < len(gs):
    j = i + 1
    while j < len(gs):
        a, b = gs[i], gs[j]
        if (a['marca'], a['envase'], a['ml']) == (b['marca'], b['envase'], b['ml']) and a['ean'] & b['ean']:
            keep, drop = (a, b) if len(a['unidad']) >= len(b['unidad']) else (b, a)
            for k in ('unidad', 'pack', 'img', 'links'):
                for kk, v in drop[k].items():
                    keep[k].setdefault(kk, v)
            keep['ean'] |= drop['ean']
            keep['nombres'] |= drop['nombres']
            gs[i] = keep
            gs.pop(j)
        else:
            j += 1
    i += 1

out = []
for g in gs:
    g['ean'] = sorted(g['ean'])
    g['nombres'] = sorted(g['nombres'])
    pu = sorted(g['unidad'].values())
    g['precio_min'], g['precio_max'] = (pu[0], pu[-1]) if pu else (None, None)
    pk = [v['por_unidad'] for v in g['pack'].values()]
    g['por_unidad_en_pack_min'] = min(pk) if pk else None
    g['tiendas'] = sorted(set(g['unidad']) | set(g['pack']))
    out.append(g)
out.sort(key=lambda g: (g['tipo'] != 'gaseosa', g['marca'], g['linea'], g['envase'], g['ml']))
json.dump(out, open('presentaciones.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(out), 'presentaciones | sin marca:', fuera)
if '-v' in sys.argv:
    for g in out:
        print(f"{g['marca']:<15}{g['linea'][:22]:<23}{g['envase']:<8}{g['ml']:>5} "
              f"{','.join(g['tiendas']):<28} u:{g['precio_min']}-{g['precio_max']} p:{g['por_unidad_en_pack_min']}")
