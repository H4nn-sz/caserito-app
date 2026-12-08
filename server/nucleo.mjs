// Servidor del asistente: recibe una pregunta y devuelve qué orden la contesta ({"orden":"fiados"}).
// Sirve igual en Cloudflare Workers (worker.mjs) y en la computadora (local.mjs).
// Proveedores, en este orden, según lo que esté configurado: IA_URL (Qwen propio, ej. Ollama),
// Groq (GROQ_API_KEY) y Cloudflare Workers AI (binding AI). Si uno falla o se queda sin cupo, pasa al siguiente.
// No guarda ni registra las preguntas.
import ordenes from '../src/ia/ordenes.js';

const { INSTRUCCION, validar } = ordenes;
const ORIGENES = /^(https:\/\/h4nn-sz\.github\.io|https:\/\/localhost|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;
const usos = new Map();               // respaldo del contador cuando no hay KV

const mensajes = pregunta => [{ role: 'system', content: INSTRUCCION }, { role: 'user', content: pregunta }];

// API compatible con OpenAI (Groq, Ollama, LM Studio…)
async function compatible(url, clave, modelo, pregunta) {
  const base = { model: modelo, messages: mensajes(pregunta), temperature: 0, max_tokens: 40, response_format: { type: 'json_object' } };
  const pedir = cuerpo => fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(clave ? { authorization: 'Bearer ' + clave } : {}) },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(25000),
  });
  // sin "modo razonamiento": gasta menos y responde antes; si el proveedor no acepta el campo, se pide sin él
  let r = await pedir({ ...base, reasoning_effort: 'none' });
  if (r.status === 400) r = await pedir({ ...base, max_tokens: 600 });
  if (!r.ok) throw new Error('proveedor ' + r.status);
  return (await r.json()).choices?.[0]?.message?.content;
}

export function proveedores(env) {
  const lista = [];
  if (env.IA_URL) lista.push(p => compatible(env.IA_URL, env.IA_CLAVE, env.IA_MODELO || 'qwen3:4b', p));
  if (env.GROQ_API_KEY) lista.push(p => compatible('https://api.groq.com/openai/v1/chat/completions', env.GROQ_API_KEY, env.GROQ_MODELO || 'qwen/qwen3.8-27b', p));
  if (env.AI) lista.push(async p => {
    const r = await env.AI.run(env.CF_MODELO || '@cf/qwen/qwen3.8-27b', { messages: mensajes(p), temperature: 0, max_tokens: 40, chat_template_kwargs: { enable_thinking: false } });
    return typeof r.response === 'string' ? r.response : r.choices?.[0]?.message?.content ?? JSON.stringify(r.response);
  });
  return lista;
}

// Tope diario por código, para que un solo usuario no se acabe el cupo de todos.
async function hayCupo(env, codigo) {
  const llave = new Date().toISOString().slice(0, 10) + ':' + codigo;
  const tope = Number(env.TOPE_DIARIO || 25);
  const van = env.CUPOS ? Number(await env.CUPOS.get(llave)) || 0 : usos.get(llave) || 0;
  if (van >= tope) return false;
  if (env.CUPOS) await env.CUPOS.put(llave, String(van + 1), { expirationTtl: 172800 });
  else usos.set(llave, van + 1);
  return true;
}

export async function atender(request, env) {
  const origen = request.headers.get('origin') || '';
  const cors = ORIGENES.test(origen) ? {
    'access-control-allow-origin': origen, vary: 'origin',
    'access-control-allow-headers': 'content-type, x-caserito-codigo', 'access-control-allow-methods': 'POST, OPTIONS',
  } : {};
  const responder = (estado, cuerpo) => new Response(cuerpo ? JSON.stringify(cuerpo) : null, { status: estado, headers: { 'content-type': 'application/json', ...cors } });

  if (origen && !cors['access-control-allow-origin']) return responder(403, { error: 'origen' });
  if (request.method === 'OPTIONS') return responder(204);
  if (request.method !== 'POST' || new URL(request.url).pathname !== '/entender') return responder(404, { error: 'ruta' });

  // En internet, sin códigos configurados no atiende a nadie. SIN_CODIGOS solo lo pone local.mjs.
  const codigo = (request.headers.get('x-caserito-codigo') || '').trim();
  const codigos = String(env.CODIGOS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!env.SIN_CODIGOS && !codigos.includes(codigo)) return responder(401, { error: 'codigo' });

  let pregunta = '';
  try {
    const crudo = await request.text();
    if (crudo.length <= 2000) pregunta = String(JSON.parse(crudo).pregunta || '').trim();
  } catch (e) { /* pedido mal formado */ }
  if (!pregunta || pregunta.length > 300) return responder(400, { error: 'pregunta' });

  const lista = proveedores(env);
  if (!lista.length) return responder(503, { error: 'sin proveedor' });
  if (!env.SIN_CODIGOS && !(await hayCupo(env, codigo))) return responder(429, { error: 'cupo' });

  for (const preguntarle of lista) {
    try {
      const orden = validar(await preguntarle(pregunta));
      return responder(200, { orden: orden || 'ninguna' });
    } catch (e) { /* siguiente proveedor */ }
  }
  return responder(502, { error: 'ia' });
}
