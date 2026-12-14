// Copia la web (la misma de GitHub Pages) a www/, que es lo que Capacitor mete dentro del APK.
// Así el APK funciona sin internet: todo viaja adentro. Lo único que se baja aparte es el modelo
// de voz Whisper, y solo si el bodeguero lo pide.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const destino = path.join(raiz, 'www');
const ARCHIVOS = ['index.html', 'styles.css', 'catalogo.js', 'data.js', 'app.js', 'manifest.json', 'icon.svg', 'sw.js'];
const CARPETAS = [['src/data', /\.js$/], ['src/ui', /\.js$/], ['src/ia', /\.js$/], ['img/productos', /\.(webp|svg)$/]];

fs.rmSync(destino, { recursive: true, force: true });
fs.mkdirSync(destino, { recursive: true });
let n = 0;
for (const f of ARCHIVOS) { fs.copyFileSync(path.join(raiz, f), path.join(destino, f)); n++; }
for (const [dir, filtro] of CARPETAS) {
  const origen = path.join(raiz, dir);
  if (!fs.existsSync(origen)) continue;
  fs.mkdirSync(path.join(destino, dir), { recursive: true });
  for (const f of fs.readdirSync(origen)) if (filtro.test(f)) { fs.copyFileSync(path.join(origen, f), path.join(destino, dir, f)); n++; }
}
console.log(`${n} archivos copiados a www/`);
