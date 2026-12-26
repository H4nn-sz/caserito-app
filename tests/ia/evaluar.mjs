// Mide si el modelo consulta lo correcto para cada pregunta. Necesita el servidor encendido (npm run ia).
//   npm run ia:evaluar            (otro servidor: IA=https://… CODIGO=… npm run ia:evaluar)
//   npm run ia:evaluar -- 6       (solo las primeras 6)
import fs from 'node:fs';

const url = process.env.IA || 'http://localhost:8787';
const casos = JSON.parse(fs.readFileSync(new URL('./preguntas.json', import.meta.url), 'utf8')).slice(0, Number(process.argv[2]) || undefined);
let bien = 0; const tiempos = [], f = new Date();
const hoy = `${f.toLocaleDateString('es-PE', { weekday: 'long' })} ${f.toISOString().slice(0, 10)}`;
for (const [pregunta, valen] of casos) {
  const t = Date.now();
  const r = await fetch(url + '/conversar', { method: 'POST', headers: { 'content-type': 'application/json', 'x-caserito-codigo': process.env.CODIGO || '' }, body: JSON.stringify({ hoy, mensajes: [{ role: 'user', content: pregunta }] }) });
  const j = await r.json().catch(() => ({ error: r.status }));
  tiempos.push((Date.now() - t) / 1000);
  // "ninguna" = contesta sin consultar datos
  const uso = j.error ? ['error ' + j.error] : j.llamadas ? j.llamadas.map(l => l.nombre) : ['ninguna'];
  const ok = uso.some(u => valen.includes(u)); if (ok) bien++;
  console.log(`${ok ? 'ok  ' : 'MAL '} ${tiempos.at(-1).toFixed(1)}s  ${pregunta} → ${(j.llamadas || []).map(l => l.nombre + JSON.stringify(l.args)).join(', ') || j.texto || j.error}${ok ? '' : ` (esperaba ${valen.join(' o ')})`}`);
}
tiempos.sort((a, b) => a - b);
console.log(`\n${bien} de ${casos.length} correctas; tiempo típico ${tiempos[Math.floor(tiempos.length / 2)].toFixed(1)}s`);
