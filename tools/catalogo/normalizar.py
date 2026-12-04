"""Convierte raw_<tienda>.json en filas.json: una fila por producto con marca, tamaño (ml),
unidades por paquete, envase, precio, stock, foto y enlace."""
import json,re,unicodedata
def strip(s): return ''.join(c for c in unicodedata.normalize('NFD',s) if unicodedata.category(c)!='Mn')
def first(p,k):
    v=p.get(k); return v[0] if isinstance(v,list) and v else None
rows=[]
for st in ['plazavea','wong','metro','makro']:
    for p in json.load(open(f'raw_{st}.json',encoding='utf-8')):
        for it in p['items']:
            off=it['sellers'][0]['commertialOffer']
            n=it.get('nameComplete') or p['productName']; ln=strip(n.lower())
            m=re.findall(r'(\d+(?:[.,]\d+)?)\s*(ml|l|lt|lts|litros?)\b',ln)
            ml=None
            if m:
                v,u=m[-1]; v=float(v.replace(',','.')); ml=round(v if u=='ml' else v*1000)
            units=1
            mm=re.search(r'\b(?:paquete|pack|caja|six pack|x)\s*(\d+)\b(?![.,]?\d*\s*(?:ml|l|lt|lts|litros?)\b)',ln) or re.search(r'\b(\d+)\s*(?:un|unid|unidades)\b',ln)
            if mm: units=int(mm.group(1))
            if 'six pack' in ln: units=6
            if re.search(r'two ?pack|2 ?pack',ln): units=2
            if re.search(r'six ?pack',ln): units=6
            mp=re.search(r'\b(\d+) ?pack\b',ln)
            if mp: units=int(mp.group(1))
            pack = units>1 or 'pack' in ln or 'paquete' in ln
            mixto = '+' in n or 'tripack' in ln
            env = 'lata' if 'lata' in ln else 'vidrio' if re.search(r'vidrio|vidiro',ln) else 'botella'
            rows.append(dict(tienda=st,nombre=n.strip(),marca=p['brand'],ean=it.get('ean') or '',
                ml=ml,unidades=units,pack=pack,mixto=mixto,envase=env,envase_ficha=first(p,'Envase'),sabor_ficha=first(p,'Sabor'),
                categoria=(p['categories'][0] if p.get('categories') else ''),
                precio=off.get('Price'),precio_lista=off.get('ListPrice'),stock=off.get('AvailableQuantity'),
                img=it['images'][0]['imageUrl'] if it.get('images') else '',link=p.get('link')))
json.dump(rows,open('filas.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
print(len(rows))
