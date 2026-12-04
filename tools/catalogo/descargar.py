"""Descarga todos los productos de la sección Gaseosas de supermercados peruanos
que usan la plataforma VTEX (API pública de catálogo, sin login).
Deja un raw_<tienda>.json por tienda en la carpeta actual."""
import json, time, urllib.request

FUENTES = {
    'plazavea': 'https://www.plazavea.com.pe/api/catalog_system/pub/products/search/bebidas/gaseosas',
    'wong': 'https://www.wong.pe/api/catalog_system/pub/products/search/aguas-y-bebidas/gaseosas',
    'metro': 'https://www.metro.pe/api/catalog_system/pub/products/search/aguas-y-bebidas/gaseosas',
    'makro': 'https://www.makro.plazavea.com.pe/api/catalog_system/pub/products/search/bebidas/gaseosas',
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
