# Guía para tomar las fotos de productos

Objetivo: fotos tipo catálogo, con el producto solo, nítido y de frente. Después se les quita el fondo
automáticamente y todas quedan en PNG transparente del mismo tamaño.

## Lo que necesitas

- Celular con cámara normal (sin filtros ni modo retrato).
- Una cartulina o papel blanco grande (A3 o más). Mejor si la apoyas en la pared y la curvas hacia la mesa, sin doblarla: así no se ve la línea del fondo.
- Luz de día junto a una ventana, **sin sol directo y sin flash**.
- Las botellas y latas limpias, secas y sin el precio pegado.

## Cómo tomar cada foto

1. Pon el producto en el centro de la cartulina, con **la etiqueta mirando de frente** a la cámara.
2. Coloca el celular **a la altura del medio de la botella**, recto, sin inclinarlo hacia arriba ni hacia abajo.
3. Aléjate un poco (aprox. 1 m) y usa el **zoom 2x**: así la botella no se ve deformada.
4. Que entre **todo el producto, desde la tapa hasta la base**, con un poco de espacio alrededor. Nada debe taparlo.
5. Toca la etiqueta en la pantalla para enfocar y espera a que se vea nítida.
6. Si aparece el reflejo de la ventana en el plástico, gira un poco la botella o muévete hasta que desaparezca.
7. Toma 2 o 3 fotos de cada una y quédate con la más nítida.

**Evita:** fondos con objetos, sombras fuertes, manos en la foto, botellas abiertas o a medio tomar, fotos borrosas.

## Nombre de cada archivo

Usa minúsculas y guiones, en este formato: `marca-presentacion-tamaño.jpg`.
Ejemplos: `inca-kola-lata-355.jpg`, `inca-kola-600.jpg`, `inca-kola-vidrio-1l.jpg`.
Si no les ponen nombre, no pasa nada: se los pongo yo al recibirlas.

## Lista de Inca Kola

Marca las que encuentres. Si ves una presentación que no está en la lista, tómale foto igual y anótala.

| ✔ | Presentación | Envase | Archivo |
|---|---|---|---|
| ☐ | Lata 355 ml | Lata | `inca-kola-lata-355.jpg` |
| ☐ | Personal 500 ml | Plástico | `inca-kola-500.jpg` |
| ☐ | Personal 600 ml | Plástico | `inca-kola-600.jpg` |
| ☐ | Vidrio 296 ml | Vidrio retornable | `inca-kola-vidrio-296.jpg` |
| ☐ | Vidrio 625 ml | Vidrio retornable | `inca-kola-vidrio-625.jpg` |
| ☐ | Vidrio 1 L | Vidrio retornable | `inca-kola-vidrio-1l.jpg` |
| ☐ | 1 L | Plástico | `inca-kola-1l.jpg` |
| ☐ | 1.5 L | Plástico | `inca-kola-1-5l.jpg` |
| ☐ | 2.25 L o 2.5 L | Plástico | `inca-kola-2-5l.jpg` |
| ☐ | 3 L | Plástico | `inca-kola-3l.jpg` |
| ☐ | Retornable 2.5 L o 3 L | Plástico retornable | `inca-kola-retornable-3l.jpg` |
| ☐ | Sin Azúcar 500/600 ml | Plástico | `inca-kola-sin-azucar-600.jpg` |
| ☐ | Sin Azúcar 1.5 L | Plástico | `inca-kola-sin-azucar-1-5l.jpg` |

Los tamaños exactos cambian según la época y la tienda: anota el que diga la etiqueta.

## Cómo enviarlas

- **Lo más fácil:** adjúntalas en el chat con Claude. Ahí se recortan, se revisan y se publican en la app.
- **Si trabajas en el repo:** cópialas en `fotos-originales/` y corre:

```bash
python -m venv .venv-fotos
.venv-fotos/Scripts/pip install -r tools/fotos/requirements.txt   # solo la primera vez
.venv-fotos/Scripts/python tools/fotos/procesar.py
```

El resultado queda en `img/productos/`: un `.webp` de 400 px (el que usa la app, se sube al repo) y un `.png` de 800 px transparente (copia de trabajo, no se sube: está en `.gitignore`).
La primera vez se descargan unos 180 MB del modelo que quita el fondo.

## Derechos

Estas fotos las toman ustedes, así que son suyas y se pueden usar en la app y en la publicidad.
Las marcas (Inca Kola, Coca-Cola, etc.) siguen siendo de sus dueños: se muestran solo para identificar el producto que se vende.
