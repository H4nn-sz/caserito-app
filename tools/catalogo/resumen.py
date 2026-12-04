"""Genera docs/catalogo/gaseosas.md a partir de presentaciones.json."""
import json, sys, collections, datetime

P = json.load(open('presentaciones.json', encoding='utf-8'))
salida = sys.argv[1] if len(sys.argv) > 1 else 'gaseosas.md'
NOM = {'plazavea': 'Plaza Vea', 'wong': 'Wong', 'metro': 'Metro', 'makro': 'Makro'}


def tam(ml):
    if ml < 1000:
        return f'{ml} ml'
    v = ml / 1000
    return (f'{v:.3f}'.rstrip('0').rstrip('.') + ' L')


def sol(v):
    return f'S/ {v:.2f}' if v else '—'


def precio(g):
    a, b = g['precio_min'], g['precio_max']
    if not a:
        return '—'
    return sol(a) if a == b else f'{sol(a)} – {sol(b)}'


def sabor(g):
    t = g['linea'].replace('azucar', 'azúcar').replace('pina', 'piña').replace('limon', 'limón').replace('guarana', 'guaraná')
    return t[:1].upper() + t[1:]


por_marca = collections.OrderedDict()
for g in P:
    por_marca.setdefault((g['tipo'], g['marca']), []).append(g)

n_gas = sum(1 for g in P if g['tipo'] == 'gaseosa')
n_conf = sum(1 for g in P if g['tipo'] == 'gaseosa' and len(g['tiendas']) >= 2)
L = []
w = L.append
w('# Gaseosas que se venden en el Perú — referencia para el inventario\n')
w(f'Datos extraídos el **{datetime.date.today():%d/%m/%Y}** de la sección *Gaseosas* de cuatro tiendas: '
  '**Plaza Vea, Wong, Metro** (supermercados) y **Makro** (mayorista donde compran muchas bodegas).\n')
w('Sirve para decidir qué productos, tamaños y fotos entran al catálogo de Caserito. '
  'Regla: **un producto entra al catálogo solo si aparece aquí** (o si el bodeguero lo agrega a mano).\n')
w('## Cómo leer las tablas\n')
w('- **Tiendas**: dónde se encontró. Si aparece en 2 o más, la presentación está confirmada.')
w('- **Precio súper**: precio de una unidad en el supermercado (rango entre tiendas). Es precio de venta al público, no de bodega.')
w('- **Costo por unidad en pack**: precio del paquete ÷ unidades (sobre todo Makro). Es lo más cercano al **costo** de un bodeguero.')
w('- Los datos completos (código de barras, enlace a cada tienda, foto) están en [`gaseosas-peru.json`](gaseosas-peru.json).\n')
w(f'**Total:** {len(P)} presentaciones; {n_gas} son gaseosas y {n_conf} de ellas están confirmadas en 2 o más tiendas.\n')

for tipo_titulo, tipo in (('Gaseosas', 'gaseosa'), ('Otras bebidas de la misma sección', None)):
    w(f'## {tipo_titulo}\n')
    for (t, m), gs in por_marca.items():
        if (tipo and t != tipo) or (not tipo and t == 'gaseosa'):
            continue
        w(f'### {m}' + ('' if tipo else f' ({t})') + '\n')
        w('| Sabor | Envase | Tamaño | Tiendas | Precio súper | Costo por unidad en pack |')
        w('|---|---|---|---|---|---|')
        for g in gs:
            tiendas = ', '.join(NOM[x] for x in g['tiendas']) or '—'
            w(f"| {sabor(g)} | {g['envase'].capitalize()} | {tam(g['ml'])} | {tiendas} | {precio(g)} | {sol(g['por_unidad_en_pack_min'])} |")
        w('')

open(salida, 'w', encoding='utf-8').write('\n'.join(L))
print('ok', salida)
