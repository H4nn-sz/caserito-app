"""Baja la foto de tienda de cada producto del catálogo y la deja lista para quitarle el fondo.

Las fotos de supermercado traen carteles al costado ("LIMA-LIMÓN", "600 ml"), logos arriba
y franjas de color abajo. Aquí se deja solo la columna del producto:
  1. se borran las franjas que cruzan toda la foto de lado a lado;
  2. se buscan los bloques de columnas con algo que no sea blanco;
  3. se queda el bloque más cercano al centro (el producto); los carteles van a los lados.

Uso:  python tools/catalogo/fotos.py <carpeta-de-salida>
Luego: python tools/fotos/procesar.py --entrada <carpeta> --sin-bordes-suaves
(solo baja las fotos que todavía no están en img/productos/).
"""
import json, os, re, sys, time, urllib.request
from io import BytesIO
import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(os.path.dirname(AQUI))
destino = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, 'fotos-originales', 'tiendas')
os.makedirs(destino, exist_ok=True)
CAT = [c for f in ('catalogo-app.json', 'catalogo-aguas.json') for c in json.load(open(os.path.join(AQUI, f), encoding='utf-8'))]


def bajar(url):
    url = re.sub(r'/ids/(\d+)(-\d+-\d+)?/', r'/ids/\1-1200-1200/', url)
    # VTEX busca la foto por su número: el nombre del archivo puede venir con letras rotas (ñ)
    url = re.sub(r'(/ids/\d+-1200-1200/)[^?]*', r'\1foto.jpg', url)
    for _ in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            return Image.open(BytesIO(urllib.request.urlopen(req, timeout=40).read())).convert('RGB')
        except Exception:
            time.sleep(2)
    return None


def solo_producto(im):
    a = np.asarray(im).astype(int)
    H, W, _ = a.shape
    algo = (a.min(axis=2) < 232)
    # 1. franjas horizontales que ocupan casi todo el ancho
    filas = algo.mean(axis=1) > 0.8
    algo[filas] = False
    # 2. bloques de columnas (se unen huecos de hasta 6 px)
    cols = algo.any(axis=0)
    bloques, ini, hueco = [], None, 0
    for x in range(W):
        if cols[x]:
            if ini is None:
                ini = x
            hueco = 0
        elif ini is not None:
            hueco += 1
            if hueco > 6:
                bloques.append((ini, x - hueco))
                ini, hueco = None, 0
    if ini is not None:
        bloques.append((ini, W - 1))
    # descarta motas
    bloques = [b for b in bloques if b[1] - b[0] > W * 0.04]
    if not bloques:
        return im
    # 3. el bloque cuyo centro está más cerca del centro de la foto
    x0, x1 = min(bloques, key=lambda b: abs((b[0] + b[1]) / 2 - W / 2))
    sub = algo[:, x0:x1 + 1]
    ys = np.where(sub.any(axis=1))[0]
    y0, y1 = ys[0], ys[-1]
    pad = 20
    limpio = np.full_like(a, 255)
    limpio[y0:y1 + 1, x0:x1 + 1] = a[y0:y1 + 1, x0:x1 + 1]
    out = Image.fromarray(limpio.astype('uint8'))
    return out.crop((max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad)))


hechas = faltan = 0
for c in CAT:
    if os.path.exists(os.path.join(RAIZ, 'img', 'productos', c['foto'] + '.webp')):
        continue
    if not c['foto_url']:
        print('  sin foto de tienda:', c['sku'])
        faltan += 1
        continue
    im = bajar(c['foto_url'])
    if im is None:
        print('  no se pudo bajar:', c['sku'])
        faltan += 1
        continue
    solo_producto(im).save(os.path.join(destino, c['foto'] + '.jpg'), quality=95)
    hechas += 1
print(f'{hechas} fotos listas en {destino}; {faltan} sin foto')
