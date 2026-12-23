# 🏪 Caserito — tu bodega en orden

Prototipo de app móvil para **bodegas peruanas**: ventas, inventario, ganancias, fiados y un asistente con IA (simulado por ahora).

**Estado actual y pendientes:** [`docs/estado-del-proyecto.md`](docs/estado-del-proyecto.md) (es lo más al día; partes de este README son del primer prototipo).

**Demo en vivo:** https://h4nn-sz.github.io/caserito-app/ (ábrela en el celular y usa "Agregar a pantalla de inicio")

> Es un prototipo: los datos son de demostración y se guardan solo en el navegador (`localStorage`). Puedes restaurarlos o empezar de cero desde ⚙ Ajustes.

## Qué hace

| Pantalla | Funciones |
|---|---|
| 🏠 **Inicio – vista simple** | Cuánto vendiste hoy (vs. ayer a la misma hora), ganancia de hoy y neta de 30 días, productos por acabarse, cuaderno de fiados, consejo del asistente, últimas ventas. |
| 📊 **Inicio – vista completa** | Filtro 7 días / 30 días / mes; KPIs (ventas, ganancia bruta, gastos, ganancia neta, ticket promedio); ventas o ganancia por día; lo más y lo menos vendido; horas pico; métodos de pago (efectivo, Yape, Plin, fiado); entradas, ventas y mermas de inventario; valor del inventario. |
| 🛒 **Vender** | Productos con foto, agrupados por categoría y por marca (Inca Kola, Coca-Cola, Sprite, Pepsi, 7Up…), búsqueda, canasta, cobro con cálculo de vuelto y billetes rápidos, Yape/Plin, fiado con nombre del cliente. Descuenta stock y avisa si algo se acaba. |
| 📦 **Inventario** | Lista agrupada por categoría y marca (secciones plegables), **catálogo de 204 gaseosas y aguas** (198 con foto) para agregar con un toque, **Editar lista** para quitar varios productos a la vez, renombrar categorías, foto propia desde la cámara, semáforo de stock, ficha por producto (días que le alcanza el stock, margen, ganancia), registrar entradas (mercadería), salidas (merma, consumo propio), crear, editar y eliminar productos. |
| 🧮 **Calcular** | Calculadora con historial y %; precio sugerido según cuánto quieres ganar (desde el costo del paquete); reparto de ganancias entre socios con reserva para reponer y ahorro. |
| ✨ **Asistente** | Chat que responde con tus datos: lo más/menos vendido, qué reponer (con pedido sugerido y costo), ganancia del mes, horas pico, fiados, métodos de pago, consejos. Hoy son reglas locales; está listo para conectarse a un LLM. |

## Heurísticas de Nielsen aplicadas

1. **Visibilidad del estado:** avisos (toasts) tras cada acción, contadores en la canasta, semáforo de stock, "quedará en X unidades".
2. **Lenguaje del usuario:** soles (S/), Yape, Plin, fiado, "llegó mercadería", "merma", "caserito".
3. **Control y libertad:** botón *Deshacer* en ventas, gastos, movimientos y borrados; anular venta devuelve el stock.
4. **Consistencia:** mismos botones, hojas inferiores y colores en todas las pantallas.
5. **Prevención de errores:** no deja vender más de lo que hay, avisa si vendes bajo el costo, bloquea cobro si falta dinero, confirma antes de borrar.
6. **Reconocer antes que recordar:** íconos con texto, categorías, sugerencias de montos y nombres de clientes.
7. **Flexibilidad:** vista simple para el día a día, vista completa para analizar.
8. **Diseño minimalista:** una acción principal por pantalla, números grandes.
9. **Recuperarse de errores:** mensajes claros en español ("Solo quedan 2 de…").
10. **Ayuda:** botón **?** con guía rápida.

Otros criterios: botones de 48 px o más, botón central de *Vender* al alcance del pulgar, uso con una sola mano, funciona sin internet una vez cargada (service worker).

## Fotos de productos

Las fotos son de los catálogos en línea de supermercados del Perú y **tienen derechos de sus dueños**: sirven solo para el prototipo y se reemplazarán por fotos propias antes de usar la app con clientes. Detalle en [`img/productos/CREDITOS.md`](img/productos/CREDITOS.md).

## Estructura

```
index.html      Esqueleto y navegación
styles.css      Diseño mobile-first
catalogo.js     Catálogo de gaseosas y aguas del mercado peruano (marca, tamaño, precio sugerido, código de barras)
img/productos/  Fotos de productos
data.js         Datos de demostración (46 productos, 60 días de ventas)
app.js          Lógica: pantallas, ventas, inventario, calculadora, gráficos, asistente
manifest.json   Instalable como app (PWA)
sw.js           Funciona sin conexión
```

Sin frameworks ni build: abrir `index.html` con cualquier servidor estático.

```bash
python -m http.server 5173
```

## Equipo de agentes

El proyecto se construye con un equipo de agentes de IA (Claude Code), cada uno con su área y sus archivos:
**producto-ux, frontend, datos, ia, qa, release y revisor**, coordinados por un orquestador.

- Reglas comunes: [`CLAUDE.md`](CLAUDE.md)
- Cómo trabajan y en qué orden: [`docs/flujo-de-trabajo.md`](docs/flujo-de-trabajo.md)
- Contrato de datos entre agentes: [`docs/modelo-datos.md`](docs/modelo-datos.md)
- Definición de cada agente: [`.claude/agents/`](.claude/agents/)
- Tareas: [issues](https://github.com/H4nn-sz/caserito-app/issues) con etiquetas `agente:*` y `fase-*`

## Hoja de ruta

1. **Validar con 3 a 5 bodegueros** usando este prototipo (¿entienden el flujo de venta en menos de 1 minuto?).
2. **APK (Android) sin Play Store:** envolver esta misma web con [Capacitor](https://capacitorjs.com/):
   ```bash
   npm init -y && npm i @capacitor/core @capacitor/cli @capacitor/android
   npx cap init Caserito pe.caserito.app --web-dir=.
   npx cap add android && npx cap open android   # Build > Build APK
   ```
   El `.apk` se comparte por WhatsApp o enlace. Alternativa más rápida: PWA instalada desde Chrome, o TWA con Bubblewrap.
3. **Base de datos local real** (SQLite con `@capacitor-community/sqlite` o IndexedDB) y respaldo en la nube (Supabase/Firebase) para varios celulares.
4. **IA real:** el asistente ya tiene la función `answer(pregunta)` aislada. Reemplazarla por una llamada a un backend propio que reciba un resumen de los datos (ventas por producto, stock, gastos) y consulte un LLM. Ideas: pedido sugerido al distribuidor, alertas de vencimiento, registrar ventas por voz, leer facturas con foto.
5. **Extras pedidos en el rubro:** lector de código de barras con la cámara, boleta/ticket por WhatsApp, recordatorio de fiados, varias cajas o usuarios.

## Referentes revisados

- [Kyte: POS e inventario](https://apps.apple.com/us/app/id1345983058): cada venta actualiza el inventario.
- [Xelera POS / IA para bodegas (kom.pe)](https://kom.pe/ia-para-bodegas-minimarkets/): fiado, stock y trabajo sin conexión pensados para bodegas de Lima.
- [Zúper – plataforma para bodegueros (Expreso)](https://www.expreso.com.pe/tecnologia/plataforma-digital-impulsa-la-transformacion-tecnologica-de-bodegas-peruanas-noticia/1216880/)
- [Trome: apps de inventario y caja para emprendedores](https://trome.com/emprende-trome/tips-para-emprendedores/controla-inventario-y-caja-app-esencial-para-emprendedores-y-pymes-negocios-emprendedores-noticia/)
- [Shopify – POS UI](https://www.shopify.com/retail/pos-ui) y [UXPin – Inventory App Design](https://www.uxpin.com/studio/blog/inventory-app-design/): pantallas táctiles, catálogo por categorías con imágenes, stock visible.
