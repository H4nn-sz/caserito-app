# Plan general de Caserito

**Fecha:** 07/12/2026. **Estado:** propuesta, a confirmar por el dueño. Este es el orden de prioridad de toda la app.

## Orden de trabajo

```mermaid
flowchart TD
  A["1. Funciona en un celular real<br/>APK firmado, voz, escáner, pagos"] --> B["2. No se pierden los datos<br/>SQLite en el celular"]
  B --> C["3. Prueba con 3 a 5 bodegas<br/>juntar preguntas reales"]
  C --> D["4. IA inteligente<br/>conversa con los datos del negocio"]
  D --> E["5. Nube y 20 usuarios<br/>Supabase y respaldo"]
  E --> F["6. Play Store y otros rubros"]
```

| Paso | Se da por terminado cuando | Depende del dueño |
|---|---|---|
| 1 | El APK firmado se instala y vender, dictar y escanear funcionan en un celular de gama baja | Llave de firma, celular de prueba |
| 2 | Se actualiza la app y no se pierde ninguna venta ([detalle](plan-base-de-datos.md)) | Aprobar el plan |
| 3 | 3 a 5 bodegueros la usan una semana y hay al menos 100 preguntas reales anotadas, con su permiso ([guía](investigacion/guia-prueba-bodegas.md)) | Conseguir las bodegas |
| 4 | La IA contesta bien las preguntas reales y no entrega cifras sin comprobar | Cuentas de Groq y Cloudflare ([pasos](../server/README.md)) |
| 5 | 20 usuarios con respaldo en la nube y revisión de seguridad hecha | Cuenta y pago de Supabase |
| 6 | Publicada en la tienda con política de privacidad | Cuenta de desarrollador |

Los pasos 1 y 2 van antes que la IA: una respuesta inteligente no sirve si la app se cierra o pierde las ventas.

## Entrenar a la IA

"Entrenar" no empieza por modificar el modelo. Se sube de a un escalón, midiendo en cada uno:

```mermaid
flowchart TD
  P["Escalón 1: examen<br/>preguntas reales con su respuesta correcta"] --> I["Escalón 2: instrucciones y herramientas<br/>consulta datos y calcula con el código"]
  I --> M["Escalón 3: modelo más grande<br/>Qwen 27B en un servidor"]
  M --> Q{"¿Sigue fallando<br/>en algo repetido?"}
  Q -- No --> L["Listo"]
  Q -- Sí --> F["Escalón 4: ajuste fino (LoRA)"]
```

- **Examen:** hoy hay 24 preguntas en [`tests/ia/preguntas.json`](../tests/ia/preguntas.json); `qwen3:4b` eligió bien 20.
- **Herramientas:** la IA pide los datos que necesita (ventas, stock, fiados, calculadora) y redacta. Cada cifra de la respuesta se compara con esos datos; los nombres de clientes no salen del celular.
- **Modelo más grande:** en una prueba de conversación libre (07/12/2026), `qwen3-instruct-2507:4b` aconsejó surtir primero lo que casi no se vende. Un modelo de 4B no basta para aconsejar.
- **Ajuste fino:** necesita cientos o miles de ejemplos corregidos, una tarjeta gráfica para entrenar y un servidor propio para usarlo. Es el último recurso.

## Antes de la conversación libre

- El resumen del negocio saldría del celular: necesita un permiso aparte, apagado de fábrica.
- Cada pregunta gasta más cupo que hoy: el plan gratuito alcanza para menos preguntas.
