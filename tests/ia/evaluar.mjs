// Mide si el modelo elige la orden correcta. Necesita el servidor encendido (npm run ia).
//   npm run ia:evaluar            (otro servidor: IA=https://… CODIGO=… npm run ia:evaluar)
import fs from 'node:fs';

const url = process.env.IA || 'http://localhost:8787';
const casos = JSON.parse(fs.readFileSync(new URL('./preguntas.json', import.meta.url), 'utf8'));
let bien = 0; const tiempos = [];
for (const [pregunta, esperado] of casos) {
  const t = Date.now();
  const r = await fetch(url + '/entender', { method: 'POST', headers: { 'content-type': 'application/json', 'x-caserito-codigo': process.env.CODIGO || '' }, body: JSON.stringify({ pregunta }) });
  const j = await r.json();
  tiempos.push((Date.now() - t) / 1000);
  const ok = j.orden === esperado; if (ok) bien++;
  console.log(`${ok ? 'ok  ' : 'MAL '} ${tiempos.at(-1).toFixed(1)}s  ${pregunta} → ${j.orden || j.error}${ok ? '' : ` (esperaba ${esperado})`}`);
}
tiempos.sort((a, b) => a - b);
console.log(`\n${bien} de ${casos.length} correctas; tiempo típico ${tiempos[Math.floor(tiempos.length / 2)].toFixed(1)}s`);
