"""Quita el fondo blanco de las fotos de tienda (img/productos/*.webp) sin tocar el producto.

Solo borra el blanco conectado con el borde de la foto: las etiquetas blancas de adentro se quedan.
Las fotos que ya son transparentes se saltan.

Uso: python tools/fotos/quitar-blanco.py [--entrada DIR] [--salida DIR] [nombre ...]
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

RAIZ = Path(__file__).resolve().parents[2]
BLANCO = 10   # cuánto puede alejarse del blanco puro y seguir siendo fondo (ruido del webp)


def quitar(im: Image.Image) -> Image.Image:
    c = np.asarray(im.convert('RGB')).astype(float)
    lejos = 255 - c.min(axis=2)
    claro = lejos <= BLANCO
    # Sombra o reflejo gris claro bajo el producto: solo en la base (último 5 % del alto)
    filas = np.flatnonzero((~claro).any(axis=1))
    base = filas[-1] - int((filas[-1] - filas[0]) * 0.05)
    gris = (lejos <= 60) & (c.max(axis=2) - c.min(axis=2) <= 14)
    gris[:base] = False
    claro |= gris
    etiquetas, _ = ndimage.label(claro)
    borde = np.unique(np.concatenate([etiquetas[0], etiquetas[-1], etiquetas[:, 0], etiquetas[:, -1]]))
    fondo = np.isin(etiquetas, borde[borde > 0])
    # Plástico transparente del cuello: lo que tiene producto a la izquierda y a la derecha no es fondo
    obj = ~fondo
    izq, der = np.logical_or.accumulate(obj, axis=1), np.logical_or.accumulate(obj[:, ::-1], axis=1)[:, ::-1]
    entre = fondo & izq & der
    entre[base:] = False
    fondo &= ~entre
    fondo = ~ndimage.binary_opening(~fondo, iterations=1)      # pelitos sueltos
    # En el filo, el color está mezclado con blanco: se toma el color de adentro y se calcula la transparencia
    dentro = ndimage.binary_erosion(~fondo, iterations=2)
    filo = ~fondo & ~dentro
    _, (fy, fx) = ndimage.distance_transform_edt(~dentro, return_indices=True)
    f = c[fy, fx]
    tinta = 255 - f
    fuerza = (tinta ** 2).sum(axis=2)
    alfa = np.where(fuerza > 40 ** 2, ((255 - c) * tinta).sum(axis=2) / np.maximum(fuerza, 1), 1).clip(0, 1)
    a = np.where(fondo, 0, np.where(filo, alfa, 1))
    rgb = np.where(filo[..., None] & (fuerza > 40 ** 2)[..., None], f, c)
    return Image.fromarray(np.dstack([rgb, a * 255]).round().astype('uint8'), 'RGBA')


def una(par):
    quitar(Image.open(par[0])).save(par[1], quality=88, method=4)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('solo', nargs='*')
    ap.add_argument('--entrada', type=Path, default=RAIZ / 'img' / 'productos')
    ap.add_argument('--salida', type=Path, default=RAIZ / 'img' / 'productos')
    a = ap.parse_args()
    a.salida.mkdir(parents=True, exist_ok=True)
    pendientes = []
    for r in sorted(a.entrada.glob('*.webp')):
        if a.solo and r.stem not in a.solo:
            continue
        im = Image.open(r)
        im.load()
        if im.convert('RGBA').getpixel((0, 0))[3] < 20:
            continue
        pendientes.append((r, a.salida / r.name))
    with ProcessPoolExecutor(6) as p:
        list(p.map(una, pendientes))
    print(f'{len(pendientes)} fotos sin fondo')


if __name__ == '__main__':
    main()
