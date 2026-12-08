# IA del asistente

La app responde con sus reglas. **Solo cuando no entiende**, manda la pregunta escrita a este servidor, y la IA
devuelve qué consultar (`{"orden":"fiados"}`). Las cifras las calcula la app: el servidor nunca ve las ventas.
Las órdenes posibles están en [`../src/ia/ordenes.js`](../src/ia/ordenes.js).

## Probar en la computadora (gratis, con tu Qwen)

1. Tener Ollama abierto y el modelo `qwen3:4b` (`ollama pull qwen3:4b`).
2. `npm run ia`
3. En otra ventana, abrir la app local (`node tools/servidor.mjs 5173` → http://localhost:5173).
4. En la app: Ajustes → **Asistente con IA** → dirección `http://localhost:8787`.

Esto funciona solo en esa computadora. Los celulares necesitan el servidor publicado.

## Publicar para los celulares (lo hace el dueño: son sus cuentas y claves)

**Forma fácil:** crear la cuenta gratuita de Cloudflare y ejecutar `publicar.ps1` en PowerShell. Publica el servidor con Qwen de Cloudflare (no hace falta Groq) y crea los códigos en `Documentos\llave-caserito\codigos-ia.txt`. Lo de abajo es la forma manual, y sirve para agregar Groq.

1. Crear una cuenta gratuita en Cloudflare y otra en Groq (`console.groq.com`), y en Groq generar una clave.
2. En esta carpeta: `npx wrangler login`
3. Guardar la clave y los códigos de prueba como secretos (los pide por teclado; **nunca** en un archivo ni en el chat):
   - `npx wrangler secret put GROQ_API_KEY`
   - `npx wrangler secret put CODIGOS` (un código largo por usuario, separados por comas)
4. Opcional, para el tope diario por usuario: `npx wrangler kv namespace create CUPOS` y pegar el `id` en `wrangler.toml`.
5. `npx wrangler deploy`. En cada celular: Ajustes → Asistente con IA → la dirección que mostró y su código.

Sin `CODIGOS`, el servidor publicado rechaza todo.

## Antes de usarlo con clientes

- Revisar que los planes gratuitos de Groq y Cloudflare permitan uso comercial.
- Probar con preguntas reales que Qwen elija bien (`npm run ia:evaluar`).
- Avisar en la política de privacidad que la pregunta escrita sale del celular (Ley 29733).
- No probado aún contra Groq ni Cloudflare: solo con Ollama.
