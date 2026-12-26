# Qué IA usar en el asistente

**Fecha:** 06/12/2026. **Estado:** reemplazada el 26/12/2026; lo vigente es:

> **Decisión del dueño (26/12/2026):** una IA que converse, conozca toda la app y busque en internet cuando se lo pidan. Gemma 4 26B en Cloudflare + Tavily, con las reglas como respaldo sin internet. Groq se descarta: su plan gratis bajó a 100 pedidos al día. Cómo funciona: [`server/README.md`](../server/README.md). Con esto, si el usuario acepta, los datos que hagan falta para responder sí viajan al servidor (sin nombres de clientes).

Lo que sigue es el análisis anterior.

## Lo que pide el dueño
- Que el asistente sea **muy inteligente y no se equivoque**: un error es crítico.
- Que **no consuma APIs caras**.
- Que se le pueda **hablar**.

## Qué hay hoy
Reglas fijas dentro de la app (`src/ui/asistente.js` y `answer()` en `app.js`). No hay IA. Ya sabe:
calcular "si vendo 3 galletas a 1 sol y me cuesta 2 soles, ¿cuánto gano?", ganancia de hoy / ayer / la semana / el mes,
y cuando no entiende lo dice en vez de responder otra cosa. Se le puede hablar con el micrófono.
Su límite: solo entiende frases parecidas a las que se le programaron.

## La idea central: la IA entiende, el código calcula
Los números **nunca** los escribe el modelo. Cada pregunta pasa por dos pasos:

1. **Entender** (la IA): convierte la frase del bodeguero en una orden, por ejemplo
   `ver_ganancia { periodo: "semana" }` o `calcular_ganancia { cantidad: 3, precio: 1, costo: 2 }`.
2. **Calcular y responder** (el código de la app): ejecuta esa orden con los datos del celular, en céntimos, y arma la respuesta con textos propios.

Así el modelo no puede inventar una cifra, un producto ni un precio. Si no reconoce la orden o falta un dato, la app pregunta o dice que no entendió.
Más adelante, si hace falta que la IA redacte la respuesta, se verifica que cada número del texto esté en el resultado de la herramienta; si no, se descarta.

Ventajas: es la opción más barata (una llamada corta por pregunta), la más segura, y los datos del negocio **no salen del celular**: al modelo solo viaja la frase.
Si no hay internet o falla el servicio, la app sigue con las reglas de hoy.

## Modelos comparados

Costos por millón de tokens; una pregunta mía de este tipo usa unos 2 000 de entrada y 300 de salida (estimación sin medir).

| Opción | Precio | Costo aproximado por 1 000 preguntas | Comentario |
|---|---|---|---|
| **Claude Haiku 5.5** | US$0.10 entrada / US$0.50 salida (prompts de hasta 100 000 tokens) — [página oficial](https://platform.claude.com/docs/en/about-claude/pricing) | **unos US$0.35** | Muy barato; sigue bien instrucciones y herramientas, y es el que mejor se puede probar con las 20 preguntas. |
| Qwen3.8 Flash (API de pago por uso) | unos US$0.14 / US$0.42, según [comparadores de terceros](https://deepinfra.com/blog/qwen-api-pricing-2026-guide) (sin confirmar en la página oficial) | unos US$0.33 | Costo parecido; modelo abierto, se puede cambiar de proveedor. |
| Qwen en un servidor propio | pago fijo por la máquina | desde decenas de dólares al mes aunque nadie pregunte | Solo conviene con muchísimos usuarios; hay que mantenerlo. |
| Modelo dentro del celular (Qwen3 1.7B) | sin costo por uso | US$0 | Pesa ~1.3 GB (la app debe quedar bajo 500 MB) y en celulares comunes genera pocas palabras por segundo. Descartado por ahora. |

**Con estos precios el costo ya no es el problema:** 100 bodegas haciendo 20 preguntas al día serían unas 60 000 al mes, unos **US$21** al mes. Lo que decide es cuál se equivoca menos en español peruano, así que se mide.

## Groq y Qwen (revisado el 07/12/2026)

El dueño prefiere Qwen y preguntó si con Groq sale gratis para los primeros 20 usuarios.

- En Groq **no hay Qwen 7B**. El único Qwen es `qwen/qwen3.8-27b`, en estado *preview*: Groq avisa que puede retirarlo con poco aviso y no lo recomienda para producción ([modelos](https://console.groq.com/docs/models), [retiros](https://console.groq.com/docs/deprecations)).
- Plan gratuito ([límites](https://console.groq.com/docs/rate-limits)): 30 pedidos por minuto, 1 000 por día, 8 000 tokens por minuto y **200 000 tokens por día**. El límite es de **toda la cuenta**, no por usuario. La tabla no dice claramente que sea la del plan gratuito: confirmarlo en `console.groq.com/settings/limits`.
- Estimación sin medir: con 1 000 a 2 300 tokens por pregunta alcanza para **87 a 200 preguntas al día**, es decir **4 a 10 por usuario** con 20 usuarios.
- De pago: US$0.80 entrada / US$4.00 salida por millón de tokens. Con 6 000 preguntas al mes serían unos **US$7 a 17**.
- Datos: Groq dice que por defecto no guarda las consultas (puede guardar registros hasta 30 días por fallas o abuso) ([datos](https://console.groq.com/docs/your-data)). No se revisó si los términos permiten usar el plan gratuito con clientes ni si usan los datos para entrenar.

**Para la prueba de 20 usuarios:** Groq gratis con `qwen/qwen3.8-27b`, tope diario por usuario en el servidor y las reglas locales como respaldo cuando se acabe el cupo.

## Propuesta para que sea gratis (07/12/2026)

1. **Reglas primero:** lo que la app ya entiende se responde en el celular, sin internet y sin gastar cupo.
2. **Qwen solo para lo que las reglas no entienden**, y solo para elegir la orden (unos 600 a 1 000 tokens, sin modo razonamiento).
3. **Dos cupos gratuitos:** Groq y, cuando se acabe, [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) (`@cf/qwen/qwen3.8-27b`, 10 000 neuronas al día). El servidor puede ser un [Worker gratuito](https://developers.cloudflare.com/workers/platform/limits/) (100 000 pedidos al día).
4. Si se acaban los dos, quedan las reglas.

Estimación sin medir: 390 a 580 preguntas con IA al día entre los dos, unas 20 a 29 por usuario con 20 usuarios.
Por revisar: términos de uso comercial de ambos planes gratuitos y que Qwen elija bien las órdenes en español peruano.

Descartado: Qwen dentro del celular. El más chico revisado ([Qwen3 0.6B](https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX/tree/main/onnx)) pesa unos 570 MB y, sumado a la voz, pasa el tope de 500 MB.

## Recomendación
1. Un `server/` propio que no se case con un proveedor. **Prueba inicial:** Qwen en Groq (gratis). **Alternativa:** Claude Haiku 5.5, de pago.
2. **Evaluar los modelos** con `tests/ia/preguntas.json` (20 preguntas reales de bodegueros, con la orden esperada) y quedarse con el que acierte más. Si Qwen acierta igual, se usa Qwen: es el que el dueño prefiere.
3. Mantener las **reglas locales** como respaldo sin internet.
4. **Hablar con el asistente:** ya funciona con el mismo reconocedor de voz (Whisper dentro del celular). La respuesta hablada se puede sumar después con la voz de Android.

## Reglas que no se rompen
- La clave de la IA va solo en el servidor (variable de entorno), **nunca** en la app ni en el APK.
- Al servidor solo viaja la frase y el historial corto de la conversación, con permiso del usuario (apagado de fábrica). Sin nombres de clientes ni montos del negocio.
- El asistente no vende, cobra ni borra por su cuenta: cualquier acción pide confirmación.

## Lo que falta para activarlo
- Que el dueño cree la cuenta del proveedor y la clave (esto no lo hace un asistente por su cuenta).
- Decidir dónde vive el servidor: una función en Supabase encaja con el plan de la base de datos y tiene plan gratuito.
- Escribir `server/` y las 20 preguntas de evaluación (agente `ia`).
