# Caserito — reglas del proyecto

App móvil para **bodegas peruanas**: ventas, inventario, ganancias, fiados y asistente con IA.
Es una web mobile-first (GitHub Pages) que también se empaqueta como **APK de Android con Capacitor**.

Todo agente (sesión principal o subagente) lee este archivo antes de trabajar.
**Antes de empezar una tarea, lee [`docs/estado-del-proyecto.md`](docs/estado-del-proyecto.md)** (qué funciona, qué falta, qué está por decidir) y actualízalo cuando eso cambie.

## Cómo trabajar con el dueño

- Responder en **español**, claro y corto.
- Después de **cada cambio**, un reporte en texto en el chat (qué cambió, qué archivos, cómo se verificó y qué falta probar en un celular real). Sin PDF ni documentos aparte.

## Visión

Caserito será para todos los pequeños vendedores del Perú. **Esta versión es solo para bodegas**; luego vendrán ambulantes, puestos de mercado, ropa y otros rubros. Lo compartido (voz, asistente) no debe depender del catálogo de bodega.

## Usuario final

Bodeguero/a de barrio, 30–60 años, usa el celular con una mano mientras atiende. Poco tiempo, poca paciencia con pantallas complejas.
Si una acción frecuente necesita más de 3 toques, está mal diseñada.

## Reglas de producto

- Textos en **español peruano**, simples y cálidos: "Llegó mercadería", "fiado", "merma", "vuelto", "caserito". Nada de jerga técnica.
- Dinero siempre en soles con el formato `S/ 12.50` (usar la función `money()` de `app.js`).
- Métodos de pago: efectivo, Yape, Plin, fiado.
- **Los errores son críticos:** no inventar productos, precios ni pagos; ante la duda, preguntar, y el vendedor confirma antes de registrar.
- Catálogo solo con evidencia de tiendas reales del Perú ([`docs/catalogo/`](docs/catalogo/README.md)). Fotos formales del producto, con **fondo transparente o blanco**.
- No es una app bancaria: de esas apps solo se toman referencias.
- **Mobile-first**: se diseña para 360–430 px de ancho. Botones y zonas táctiles de **48 px como mínimo**.
- Cumplir las 10 heurísticas de Nielsen. Mínimo obligatorio:
  - toda acción que cambia datos muestra un aviso y, si se puede, **Deshacer**;
  - prevenir errores (no vender más del stock, avisar si el precio es menor al costo);
  - confirmar antes de borrar.
- Vista **simple** para el día a día, vista **completa** para análisis. Lo nuevo entra primero a la vista completa.
- Debe funcionar **sin internet**. La nube es solo respaldo y sincronización.

## Reglas técnicas

- Sin frameworks ni paso de build por ahora: HTML + CSS + JavaScript (ES2020) puros. Si un agente cree que hace falta un framework, lo propone en un issue y no lo introduce por su cuenta.
- El modelo de datos está en [`docs/modelo-datos.md`](docs/modelo-datos.md). **Es el contrato entre agentes**: no se cambia sin actualizar ese documento en el mismo PR.
- Las claves de APIs (IA, nube) **nunca** van en el código de la app ni en el APK. Van en el backend (`server/`) como variables de entorno.
- Para la IA se prefiere lo que no genere costo por uso (modelo abierto o dentro del celular).
- Este repositorio es público: no se suben claves, llaves de firma, APK ni datos personales.
- Los datos del bodeguero son privados: no se mandan a ningún servicio externo sin que el usuario lo active.
- Probar localmente con `python -m http.server 5173` y abrir en tamaño celular (375×812). Antes de publicar: `npm test` y `npm run test:e2e`.

## Organización del equipo de agentes

Ver [`docs/flujo-de-trabajo.md`](docs/flujo-de-trabajo.md). Resumen:

| Agente | Archivo | Es dueño de |
|---|---|---|
| Orquestador | sesión principal | issues, `CLAUDE.md`, merges |
| producto-ux | `.claude/agents/producto-ux.md` | `docs/` (excepto `modelo-datos.md`) |
| frontend | `.claude/agents/frontend.md` | `index.html`, `styles.css`, `app.js`, `src/ui/` (y la lista `FILES` y `CACHE` de `sw.js`) |
| datos | `.claude/agents/datos.md` | `data.js`, `src/data/`, `supabase/`, `docs/modelo-datos.md` |
| ia | `.claude/agents/ia.md` | `src/ia/`, `server/`, `tests/ia/` |
| qa | `.claude/agents/qa.md` | `tests/` |
| release | `.claude/agents/release.md` | `android/`, `capacitor.config.*`, `package.json`, `tools/apk/`, `.github/workflows/`, `sw.js`, `manifest.json` |
| revisor | `.claude/agents/revisor.md` | solo lectura |
| seguridad | `.claude/agents/seguridad.md` | solo lectura: nube, cuentas, permisos y datos personales |

### Equipo de la landing page

Para cambios en `landing/` y `marca/`. Estos agentes reemplazan a `qa` y `revisor` de la app en esos cambios.

| Agente | Archivo | Es dueño de |
|---|---|---|
| landing-diseno | `.claude/agents/landing/landing-diseno.md` | `marca/` |
| landing-frontend | `.claude/agents/landing/landing-frontend.md` | `landing/` |
| landing-qa | `.claude/agents/landing/landing-qa.md` | solo lectura |
| landing-revisor | `.claude/agents/landing/landing-revisor.md` | solo lectura |

**Regla de oro: un archivo, un dueño.** Si un agente necesita cambiar algo que no es suyo, lo pide en el issue o el PR, no lo edita.

## Flujo de trabajo

1. Cada tarea es un issue de GitHub con etiqueta de agente (`agente:frontend`, etc.) y de fase (`fase-1`…).
2. Una rama por issue: `tipo/numero-descripcion` (ej. `feat/3-sqlite-local`).
3. Commits pequeños en español: `feat: registrar venta en SQLite (#3)`. **Sin línea `Co-Authored-By` ni textos de atribución**: el autor es el dueño, con su correo `noreply` de GitHub.
4. PR que cierra el issue (`Closes #3`), con capturas si cambia la UI.
5. Antes del merge: **qa** prueba y **revisor** revisa; si toca cuentas, nube, permisos de Android o datos personales, también **seguridad**. Nada entra a `main` sin eso (salvo documentación y lo que el dueño pida publicar directo, con las pruebas en verde).
6. Los agentes se usan donde aportan (qa, revisor, seguridad y trabajo en paralelo con archivos distintos); lo demás lo hace la sesión principal, que es más rápida y barata.
