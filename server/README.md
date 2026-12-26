# IA del asistente

Conversa con el bodeguero usando los datos de su app y busca en internet cuando se lo piden.

```
pregunta → servidor → la IA dice qué dato necesita → la app lo busca EN EL CELULAR → la IA redacta → la app comprueba las cifras
```

- **Qué sabe:** la guía de toda la app y 12 consultas de solo lectura ([`comun.js`](../src/ia/comun.js), [`herramientas.js`](../src/ia/herramientas.js)). No puede vender, cobrar, cambiar ni borrar.
- **Cifras:** se comprueban montos (con su signo y su cliente), cantidades y porcentajes contra los datos; si algo no cuadra, la app muestra los datos y no su texto. No se comprueban nombres de productos, fechas ni frases sin cifras (el modelo local chico llegó a decir "sin deudas" sin haberlo consultado): por eso el aviso "puede equivocarse".
- **Privacidad:** apagada de fábrica; se activa aceptando en Ajustes. Viajan la pregunta y los datos que hagan falta. Los clientes registrados viajan como "Cliente 1" y se tapan teléfonos y DNI. **Sí** viajan: nombres no registrados, de dos letras o iguales a una palabra de un producto ("Gloria").
- **Internet:** botón "Buscar en internet" (vale para una pregunta) o decirlo. Viaja solo la pregunta. El dólar sale del archivo de SUNAT, sin IA.
- **Modelo:** Gemma 4 26B en Cloudflare Workers AI. Estimado: ~47 neuronas por pregunta (2 llamadas), unas 200 al día gratis para toda la cuenta. Sin medir en Cloudflare.

## Probar en la computadora (gratis)

1. Ollama abierto, con contexto de 8192 (`OLLAMA_CONTEXT_LENGTH=8192`; con 4096 no entran las instrucciones).
2. `npm run ia` (otro modelo: `IA_MODELO=…`; para probar internet: `TAVILY_API_KEY`).
3. Abrir la app local (`node tools/servidor.mjs 5173`) → Ajustes → **Asistente con IA** → `http://localhost:8787`.
4. `npm run ia:evaluar` mide si consulta lo correcto. Sin tarjeta gráfica tarda alrededor de un minuto por pregunta.

## Publicar para los celulares (lo hace el dueño: son sus cuentas y claves)

1. Crear la cuenta gratuita de Cloudflare. Para internet, también la de Tavily (1 000 búsquedas gratis al mes, sin tarjeta).
2. Ejecutar `publicar.ps1` en PowerShell. Publica el servidor, crea los códigos en `Documentos\llave-caserito\codigos-ia.txt` y pregunta si se quiere pegar la clave de Tavily. Las claves **nunca** van en un archivo del repositorio ni en el chat.
3. En cada celular: Ajustes → Asistente con IA → la dirección, su código y aceptar.

Sin `CODIGOS`, el servidor publicado rechaza todo. Topes por código: 15 preguntas y 5 búsquedas al día. Necesitan el KV `CUPOS`, que crea el script; sin él, el conteo se pierde cuando Cloudflare reinicia el servidor. No repartir códigos sin KV.

## Antes de usarlo con clientes

- Correr `ia:evaluar` contra el servidor publicado y probar en un celular.
- Aviso de privacidad revisado por un abogado: los datos salen del Perú (Ley 29733).
- Los términos de Tavily permiten entrenar con lo que se le envía.
