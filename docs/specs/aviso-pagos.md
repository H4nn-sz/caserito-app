# Avisar pagos de Yape/Plin en voz alta

**Para qué:** el bodeguero oye "Giancarlo te yapeó 20 soles" sin dejar de atender, y no depende de la captura que le muestra el cliente.

## Cómo funciona
- Solo en la **app Android**. La web y el iPhone no pueden leer notificaciones de otras apps.
- Está **apagado** de fábrica. Ajustes → *Avisar pagos Yape/Plin* → Activar → dar el permiso de "acceso a notificaciones".
- La parte nativa (`AvisoPagosService`) lee solo las notificaciones de Yape (`com.bcp.innovacxion.yapeapp`) y BBVA (`com.bbva.nxt_peru`) y habla con la voz del celular, aun con Caserito cerrado.
- No usa ninguna API de Yape (no es una integración oficial) ni envía datos fuera del celular.

## Reglas contra errores
- Solo se anuncia si el texto dice claramente que **te** pagaron y el monto no es ambiguo (`ParserPago`).
- Pedidos de cobro, pagos que tú hiciste y publicidad no se anuncian.
- Si un aviso trae "S/" y no se entiende, aparece en "Avisos que no entendí".
- El aviso **no registra la venta** ni reemplaza revisar el movimiento en Yape.

## Pendiente de comprobar en un celular real
- El texto exacto de las notificaciones: los formatos de las pruebas salen de capturas publicadas por proyectos abiertos y Yape puede cambiarlos.
- Plin desde otros bancos (Interbank, Scotiabank): faltan ejemplos reales.
- Celulares que cierran apps para ahorrar batería (Xiaomi, Huawei, Oppo): puede hacer falta quitarle la restricción a Caserito.
- Android 13 o más con APK instalado a mano: hay que "Permitir ajustes restringidos".
- Para Play Store, el acceso a notificaciones es un permiso sensible: revisar la política antes de publicar.
