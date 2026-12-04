"""Convierte fotos de productos en imágenes de catálogo uniformes.

Para cada foto de `fotos-originales/`:
  1. quita el fondo (rembg),
  2. recorta al borde del producto,
  3. lo centra en un lienzo cuadrado transparente con el mismo margen para todos,
  4. guarda `img/productos/<nombre>.png` (800 px, original) y `<nombre>.webp` (400 px, para la app).

Uso:
  python -m venv .venv-fotos && .venv-fotos/Scripts/pip install -r tools/fotos/requirements.txt
  .venv-fotos/Scripts/python tools/fotos/procesar.py                 # procesa todo
  .venv-fotos/Scripts/python tools/fotos/procesar.py inca-kola-600   # solo esa foto
Opciones: --modelo birefnet-general (más fino, más lento) · --sin-bordes-suaves · --entrada / --salida
"""
import argparse
import sys
from pathlib import Path

from PIL import Image, ImageFilter, ImageOps

RAIZ = Path(__file__).resolve().parents[2]
EXT = {'.jpg', '.jpeg', '.png', '.webp', '.heic'}


def recortar_producto(im: Image.Image, umbral: int = 16) -> Image.Image:
    """Recorta al rectángulo donde hay producto (alfa > umbral)."""
    alfa = im.getchannel('A').point(lambda a: 255 if a > umbral else 0)
    caja = alfa.getbbox()
    return im.crop(caja) if caja else im


def solo_objeto_principal(im: Image.Image) -> Image.Image:
    """Deja solo la mancha más grande (el producto): borra textos, franjas o sombras sueltas."""
    try:
        import numpy as np
        from scipy import ndimage
    except ImportError:
        return im
    a = np.array(im.getchannel('A'))
    etiquetas, n = ndimage.label(a > 24)
    if n <= 1:
        return im
    tamanos = ndimage.sum(np.ones_like(a), etiquetas, index=range(1, n + 1))
    principal = int(np.argmax(tamanos)) + 1
    # conserva también piezas grandes pegadas al producto (p. ej. la tapa separada por un brillo)
    grandes = [i + 1 for i, t in enumerate(tamanos) if t >= tamanos[principal - 1] * 0.08]
    mascara = np.isin(etiquetas, grandes)
    a[~mascara] = 0
    im.putalpha(Image.fromarray(a))
    return im


def limpiar_alfa(im: Image.Image) -> Image.Image:
    """Quita halos y puntitos sueltos del borde sin endurecerlo."""
    a = im.getchannel('A')
    a = a.point(lambda v: 0 if v < 10 else (255 if v > 245 else v))
    im.putalpha(a)
    return im


def en_lienzo(im: Image.Image, lado: int, margen: float = 0.06) -> Image.Image:
    """Centra el producto en un cuadrado transparente, ocupando el mismo alto o ancho útil."""
    util = int(lado * (1 - 2 * margen))
    k = min(util / im.width, util / im.height)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    lienzo = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    lienzo.paste(im, ((lado - im.width) // 2, (lado - im.height) // 2), im)
    return lienzo


def procesar(ruta: Path, salida: Path, sesion, bordes_suaves: bool) -> None:
    from rembg import remove

    foto = ImageOps.exif_transpose(Image.open(ruta)).convert('RGB')
    # Las fotos de celular son enormes: 2000 px de alto bastan y aceleran el recorte.
    foto.thumbnail((2000, 2000), Image.LANCZOS)
    sin_fondo = remove(
        foto, session=sesion, alpha_matting=bordes_suaves,
        alpha_matting_foreground_threshold=240, alpha_matting_background_threshold=20,
        alpha_matting_erode_size=8,
    ).convert('RGBA')
    producto = limpiar_alfa(recortar_producto(solo_objeto_principal(sin_fondo)))
    # Un toque de nitidez para que se vea limpio al achicarse
    rgb = producto.convert('RGB').filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))
    rgb.putalpha(producto.getchannel('A'))

    nombre = ruta.stem.lower().replace(' ', '-')
    salida.mkdir(parents=True, exist_ok=True)
    en_lienzo(rgb, 800).save(salida / f'{nombre}.png', optimize=True)
    en_lienzo(rgb, 400).save(salida / f'{nombre}.webp', quality=88, method=6)
    print(f'  ok  {ruta.name} -> img/productos/{nombre}.png / .webp')


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('solo', nargs='*', help='nombres de archivo (sin extensión) a procesar; vacío = todos')
    ap.add_argument('--entrada', type=Path, default=RAIZ / 'fotos-originales')
    ap.add_argument('--salida', type=Path, default=RAIZ / 'img' / 'productos')
    ap.add_argument('--modelo', default='isnet-general-use')
    ap.add_argument('--sin-bordes-suaves', action='store_true')
    args = ap.parse_args()

    fotos = sorted(p for p in args.entrada.iterdir() if p.suffix.lower() in EXT)
    if args.solo:
        fotos = [p for p in fotos if p.stem in args.solo]
    if not fotos:
        print(f'No hay fotos en {args.entrada}', file=sys.stderr)
        return 1

    from rembg import new_session
    print(f'Modelo: {args.modelo} (la primera vez se descarga)')
    sesion = new_session(args.modelo)
    errores = 0
    for p in fotos:
        try:
            procesar(p, args.salida, sesion, not args.sin_bordes_suaves)
        except Exception as e:  # una foto mala no detiene las demás
            errores += 1
            print(f'  ERROR {p.name}: {e}', file=sys.stderr)
    print(f'Listo: {len(fotos) - errores} de {len(fotos)} fotos.')
    return 1 if errores else 0


if __name__ == '__main__':
    sys.exit(main())
