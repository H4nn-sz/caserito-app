# Cómo trabaja el equipo de agentes

## El equipo

```
                    🧭 ORQUESTADOR (tú + sesión principal de Claude Code)
                    planifica · crea issues · asigna · aprueba merges
                                         │
   ┌──────────────┬──────────────┬───────┴──────┬──────────────┬──────────────┐
   🎨 producto-ux  📱 frontend     🗄️ datos        ✨ ia           📦 release
   specs y textos  pantallas      almacenamiento  asistente IA   APK y deploy
   └──────────────┴──────────────┴──────┬───────┴──────────────┴──────────────┘
                                        │ cada PR pasa por
                          🧪 qa  +  🔍 revisor  +  🛡 seguridad
```

Los agentes están definidos en `.claude/agents/`. Claude Code los usa como **subagentes**:
la sesión principal los invoca sola cuando la tarea coincide con su descripción, o puedes pedirlo directo:

> "Usa el agente **qa** para probar la pantalla de Vender en tamaño celular."
> "Que el agente **producto-ux** escriba la especificación del issue #5."

## Ciclo de una tarea

1. **Orquestador** crea el issue con: objetivo, criterios de aceptación, etiqueta `agente:*` y `fase-*`.
2. Si la tarea tiene pantalla nueva → primero **producto-ux** escribe la especificación en `docs/specs/`.
3. El agente dueño la implementa en su rama `tipo/numero-descripcion`.
4. **qa** la prueba (y agrega pruebas automáticas en `tests/`).
5. **revisor** revisa el diff (errores, privacidad, reglas de `CLAUDE.md`).
6. Si el cambio toca cuentas, nube, permisos de Android o datos personales, **seguridad** lo revisa también.
7. Tú apruebas y haces merge. **release** publica.

## Trabajo en paralelo

Dos tareas van en paralelo **solo si no tocan los mismos archivos** (ver tabla de dueños en `CLAUDE.md`).
Para paralelo real, abre una sesión de Claude Code por tarea, cada una con su propia rama (worktree):

- Sesión A: "Toma el issue #1 (datos: SQLite)"
- Sesión B: "Toma el issue #2 (release: APK con Capacitor)"

Cuando las dos terminan, la sesión principal revisa ambos PR y los une en orden.

## Fases

| Fase | Objetivo | Agentes |
|---|---|---|
| **1. Cimientos** | Capa de datos con API (hecha), APK (hecho, falta la llave de firma), pruebas base (hechas); falta que la app use la API (#5) y SQLite (#4) | datos, frontend, release, qa |
| **2. Funciones de bodega** | Hechas: dictar venta, escáner, WhatsApp, aviso de pagos y cuadre. Falta: validar con bodegueros | producto-ux, frontend, qa |
| **3. IA real** | Backend seguro + asistente con herramientas; antes se elige el modelo (se prefiere sin costo por uso) | ia, datos, revisor, seguridad |
| **4. Nube** | Respaldo y varios celulares por bodega (Supabase), según [`plan-base-de-datos.md`](plan-base-de-datos.md) | datos, release, seguridad |

## El agente de IA dentro de la app (fase 3)

Empezamos con **un solo agente con herramientas**, no varios agentes. Es más barato y falla menos.

```
App (celular) ──pregunta + resumen de datos──▶ server/ (backend propio, guarda la clave)
                                                    │
                                              Modelo de IA
                                                    │ pide herramientas
                                                    ▼
             ver_ventas · ver_stock · sugerir_pedido · ver_fiados · calcular_precio
             (mismas funciones de la API de datos de docs/modelo-datos.md)
```

Más adelante, si crece, se divide en especialistas coordinados por el asistente:
**Compras** (pedidos y stock), **Finanzas** (ganancias y reparto), **Cobranza** (fiados) y **Precios** (márgenes).

Reglas del asistente:
- Responde en español peruano, corto, con montos en S/.
- Nunca inventa cifras: todo número sale de una herramienta.
- No ejecuta acciones (vender, borrar, cobrar) sin confirmación del bodeguero.
- Si no hay internet, cae al modo actual de reglas locales (`answer()` en `app.js`).
