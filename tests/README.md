# Pruebas de Caserito

```
npm ci                        # una vez
npm test                      # unitarias: datos, voz, escáner (node:test, segundos)
npx playwright install chromium   # una vez, para las de punta a punta
npm run test:e2e              # la app en Chromium tamaño celular (375×812)
```

| Carpeta | Qué prueba |
|---|---|
| `datos/` | Contrato de datos (`src/data/`), migraciones |
| `datos/sqlite.test.js` | SQLite real (el de Node) con un plugin simulado: migración, fallas a mitad y 600 operaciones al azar comparadas con `localStorage` |
| `ui/asistente.test.js` | Preguntas al asistente sin IA |
| `e2e/sqlite.spec.mjs` | La app como en Android: vender, cerrar, abrir y exportar |
| `ui/voz.test.js` | Dictar venta: de texto a canasta (incluye textos reales de Whisper) |
| `ui/escaner.test.js` | Código de barras: normalización y búsqueda en el catálogo real |
| `e2e/ventas.spec.mjs` | Venta en efectivo con vuelto, pago incompleto, Deshacer, fiado y cobro, mercadería, anular venta, límite de stock |
| `e2e/nuevo.spec.mjs` | Dictar venta (escrita), escáner (código escrito), WhatsApp: nota de venta y recordar deuda |

Las pruebas `e2e` **fallan si aparece un error en la consola** (`e2e/ayuda.mjs`).
Cada prueba empieza con la bodega de demostración, que siempre trae los mismos datos.

El micrófono y la cámara no se pueden probar aquí: la voz y el escáner se prueban escribiendo el texto o el código.

En GitHub, `.github/workflows/pruebas.yml` corre todo en cada PR y en cada cambio a `main`.
Si falla, el reporte de Playwright queda como artefacto (`reporte-playwright`).
