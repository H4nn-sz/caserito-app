"""Versión rápida de las fotos: deja el producto sobre FONDO BLANCO puro, cuadrado y centrado.

Sirve para fotos de tienda que ya vienen con fondo blanco (después de quitarles el cartel con fotos.py).
No hace falta quitar el fondo: en la app las fotos van dentro de un recuadro blanco.

Uso: python tools/catalogo/fondo_blanco.py <carpeta-con-jpg> [carpeta-salida]
Solo procesa las fotos que todavía no tienen .webp en la salida (por defecto img/productos/).
"""
import os, sys, glob
import numpy as np
from PIL import Image, ImageFilter

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(os.path.dirname(AQUI))
entrada = sys.argv[1]
salida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(RAIZ, 'img', 'productos')
LADO, MARGEN = 400, 0.06

hechas = 0
for ruta in sorted(glob.glob(os.path.join(entrada, '*.jpg'))):
    nombre = os.path.splitext(os.path.basename(ruta))[0]
    destino = os.path.join(salida, nombre + '.webp')
    if os.path.exists(destino):
        continue
    a = np.asarray(Image.open(ruta).convert('RGB')).astype(np.int16)
    # El gris casi blanco del fondo pasa a blanco puro (#fff)
    casi_blanco = a.min(axis=2) >= 240
    a[casi_blanco] = 255
    im = Image.fromarray(a.astype('uint8'))
    algo = ~casi_blanco
    ys, xs = np.where(algo)
    if len(xs):
        im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    interior = int(LADO * (1 - 2 * MARGEN))
    r = interior / max(im.size)
    im = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=1.0, percent=50, threshold=2))
    lienzo = Image.new('RGB', (LADO, LADO), (255, 255, 255))
    lienzo.paste(im, ((LADO - im.width) // 2, (LADO - im.height) // 2))
    lienzo.save(destino, quality=88, method=6)
    hechas += 1
print(hechas, 'fotos con fondo blanco en', salida)
