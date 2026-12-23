# 🏪 Caserito — tu bodega en orden

App móvil para **bodegas peruanas**: ventas, inventario, ganancias, fiados, dictado por voz y un asistente con IA.
Es una web mobile-first que también se instala como **APK de Android** (Capacitor).

**Demo en vivo:** https://h4nn-sz.github.io/caserito-app/ (ábrela en el celular y usa "Agregar a pantalla de inicio")

**Estado detallado y pendientes:** [`docs/estado-del-proyecto.md`](docs/estado-del-proyecto.md).

> Es un prototipo: los datos se guardan solo en el celular o el navegador (`localStorage`). Al abrirla por primera vez eliges empezar con "mi bodega" vacía o con datos de ejemplo, y puedes cambiar desde ⚙ Ajustes.

## Qué hace

| Pantalla | Funciones |
|---|---|
| 🏠 **Inicio – vista simple** | Cuánto vendiste hoy (vs. ayer a la misma hora), ganancia de hoy y neta de 30 días, productos por acabarse, cuaderno de fiados, consejo del asistente, últimas ventas. |
| 📊 **Inicio – vista completa** | Filtro 7 días / 30 días / mes; ventas, ganancia bruta, gastos, ganancia neta y ticket promedio; lo más y lo menos vendido; horas punta; métodos de pago (efectivo, Yape, Plin, fiado); entradas, ventas y mermas; valor del inventario. |
| 🛒 **Vender** | Productos con foto por categoría y marca, búsqueda, **escáner de código de barras**, **dictado de la venta por voz**, canasta, cobro con vuelto y billetes rápidos, Yape/Plin y fiado. Confirmación grande al cobrar, aviso de precios raros y de productos repetidos. Descuenta stock y avisa si algo se acaba. |
| 📦 **Inventario** | Lista por categoría y marca, **catálogo de 139 gaseosas peruanas** para agregar con un toque, foto propia desde la cámara, semáforo de stock, ficha por producto (días que alcanza, margen, ganancia), entradas de mercadería, mermas y consumo propio. |
| 🧮 **Calcular** | Calculadora con historial y %, precio sugerido según cuánto quieres ganar y reparto de ganancias entre socios. |
| ✨ **Asistente** | Responde con tus datos: qué reponer, ganancia del mes, horas punta, fiados, métodos de pago. Las reglas locales responden primero; la IA (Qwen) solo entra si las reglas no entienden y **viene apagada de fábrica**. |
| 💬 **WhatsApp** | Nota de venta y recordatorio de fiado. El vendedor revisa el mensaje antes de enviarlo. |
| 🔔 **Avisos de pago** (solo Android) | Lee en voz alta los pagos de Yape y Plin que llegan y arma el cuadre del día. |

**Voz:** usa Whisper `small` dentro del celular (en el APK ya viene incluido), con la lista de productos como pista para no confundir "Inca Kola" con "Coca-Cola".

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

## Catálogo y fotos

El catálogo no se inventa: sale de la sección Gaseosas de Plaza Vea, Wong, Metro y Makro (03/12/2026). Entra solo lo que se vende en 2 o más de esas tiendas: **139 gaseosas**. La evidencia está en [`docs/catalogo/`](docs/catalogo/README.md).

Las fotos de productos vienen de los catálogos en línea de esas tiendas y **tienen derechos de sus dueños**: se usan solo en este prototipo y hay que reemplazarlas antes de usar la app con clientes o publicarla en una tienda. Detalle en [`img/productos/CREDITOS.md`](img/productos/CREDITOS.md) y [guía de fotos](docs/fotos/guia-fotos.md).

## Estructura

```
index.html, styles.css, app.js   La app: pantallas, ventas, inventario, calculadora, gráficos
src/data/        Acceso a los datos (toda la app guarda por aquí)
src/ui/          Voz (Whisper), escáner, asistente, cuadre del día
src/ia/          Órdenes que la IA puede pedir y su validación
catalogo.js      Catálogo de gaseosas (generado por tools/catalogo/, no se edita a mano)
data.js          Datos de ejemplo (60 días de ventas simuladas)
server/          Servidor del asistente (Cloudflare Workers o tu computadora)
android/         Proyecto de Android (Capacitor)
landing/, marca/ Página de presentación y marca
tests/           Pruebas de datos, interfaz, IA y de punta a punta (Playwright)
docs/            Estado, plan, modelo de datos y especificaciones
```

Sin frameworks ni paso de build: HTML, CSS y JavaScript puros.

```bash
python -m http.server 5173   # abrir en tamaño celular (375×812)
npm test                     # pruebas
npm run test:e2e             # pruebas de punta a punta
```

GitHub corre las pruebas en cada PR y en `main`, y construye el APK de prueba ([cómo instalarlo](docs/instalar-apk.md)).

## Equipo de agentes

El proyecto se construye con un equipo de agentes de IA (Claude Code), cada uno con su área y sus archivos:
**producto-ux, frontend, datos, ia, qa, release, revisor y seguridad**, coordinados por un orquestador, más un equipo aparte para la landing.

- Reglas comunes: [`CLAUDE.md`](CLAUDE.md)
- Cómo trabajan y en qué orden: [`docs/flujo-de-trabajo.md`](docs/flujo-de-trabajo.md)
- Contrato de datos entre agentes: [`docs/modelo-datos.md`](docs/modelo-datos.md)
- Definición de cada agente: [`.claude/agents/`](.claude/agents/)

## Lo que sigue

1. **Probar en un celular real:** instalar el APK, dictar ventas con ruido, escanear y los avisos de Yape/Plin.
2. **Prueba con 3 a 5 bodegas** ([guía](docs/investigacion/guia-prueba-bodegas.md)).
3. **Base de datos:** SQLite en el celular (fase 2) y respaldo en Supabase ([plan](docs/plan-base-de-datos.md)). Hoy, con unas 60 ventas al día, el almacenamiento del navegador se llena en 14 a 18 meses.
4. **APK firmado** y versión `v0.1.0`.
5. **Asistente con IA en el celular:** publicar `server/` con su revisión de seguridad.

Orden completo de prioridades: [`docs/plan-general.md`](docs/plan-general.md).

## Referentes revisados

- [Kyte: POS e inventario](https://apps.apple.com/us/app/id1345983058): cada venta actualiza el inventario.
- [Xelera POS / IA para bodegas (kom.pe)](https://kom.pe/ia-para-bodegas-minimarkets/): fiado, stock y trabajo sin conexión pensados para bodegas de Lima.
- [Zúper – plataforma para bodegueros (Expreso)](https://www.expreso.com.pe/tecnologia/plataforma-digital-impulsa-la-transformacion-tecnologica-de-bodegas-peruanas-noticia/1216880/)
- [Trome: apps de inventario y caja para emprendedores](https://trome.com/emprende-trome/tips-para-emprendedores/controla-inventario-y-caja-app-esencial-para-emprendedores-y-pymes-negocios-emprendedores-noticia/)
- [Shopify – POS UI](https://www.shopify.com/retail/pos-ui) y [UXPin – Inventory App Design](https://www.uxpin.com/studio/blog/inventory-app-design/): pantallas táctiles, catálogo por categorías con imágenes, stock visible.
