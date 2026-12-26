// Prueba en la computadora con tu propio Qwen (Ollama), gratis y sin cuentas:
//   npm run ia
// Solo escucha en esta computadora (127.0.0.1); no queda abierto a la red.
import http from 'node:http';
import { atender } from './nucleo.mjs';

const puerto = Number(process.env.PUERTO || 8787);
const env = {
  IA_URL: process.env.IA_URL || 'http://localhost:11434/v1/chat/completions',
  IA_MODELO: process.env.IA_MODELO || 'qwen3:4b',
  IA_ESPERA: process.env.IA_ESPERA || 170000,           // una computadora sin tarjeta gráfica tarda
  TAVILY_API_KEY: process.env.TAVILY_API_KEY,
  SIN_CODIGOS: true,
};

http.createServer(async (req, res) => {
  const trozos = [];
  let n = 0;
  for await (const t of req) { n += t.length; if (n > 60000) { res.writeHead(413).end(); return; } trozos.push(t); }
  const pedido = new Request('http://localhost' + req.url, {
    method: req.method,
    headers: req.headers,
    body: ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ? undefined : Buffer.concat(trozos),
  });
  const r = await atender(pedido, env);
  res.writeHead(r.status, Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
}).listen(puerto, '127.0.0.1', () => console.log(`IA de Caserito en http://localhost:${puerto} (modelo ${env.IA_MODELO})`));
