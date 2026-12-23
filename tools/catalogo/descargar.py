"""Descarga todos los productos de una sección de supermercados peruanos
Uso: python descargar.py [gaseosas|aguas]   (por defecto gaseosas)
Son tiendas que usan la plataforma VTEX (API pública de catálogo, sin login).
Deja un raw_<tienda>.json por tienda en la carpeta actual."""
import json, sys, time, urllib.request

SECCION = sys.argv[1] if len(sys.argv) > 1 else 'gaseosas'
assert SECCION in ('gaseosas', 'aguas'), 'Sección desconocida: ' + SECCION

FUENTES = {
    'plazavea': 'https://www.plazavea.com.pe/api/catalog_system/pub/products/search/bebidas/' + SECCION,
    'wong': 'https://www.wong.pe/api/catalog_system/pub/products/search/aguas-y-bebidas/' + SECCION,
    'metro': 'https://www.metro.pe/api/catalog_system/pub/products/search/aguas-y-bebidas/' + SECCION,
    'makro': 'https://www.makro.plazavea.com.pe/api/catalog_system/pub/products/search/bebidas/' + SECCION,
}


def pagina(url):
    for _ in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            return json.load(urllib.request.urlopen(req, timeout=40))
        except Exception:
            time.sleep(2)
    return None


for tienda, base in FUENTES.items():
    productos, desde = [], 0
    while desde < 2500:  # VTEX no deja pasar de 2500
        lote = pagina(f'{base}?_from={desde}&_to={desde + 49}')
        if not lote:
            break
        productos += lote
        desde += 50
        if len(lote) < 50:
            break
    json.dump(productos, open(f'raw_{tienda}.json', 'w', encoding='utf-8'), ensure_ascii=False)
    print(tienda, len(productos), 'productos')
