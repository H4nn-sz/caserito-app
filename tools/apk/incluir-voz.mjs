// Mete el reconocedor de voz (Whisper small) DENTRO de la web que va en el APK, para que funcione sin internet
// y sin que el bodeguero tenga que bajar nada.
//
//   node tools/apk/incluir-voz.mjs            → pone todo en www/ (lo que usa Capacitor)
//   node tools/apk/incluir-voz.mjs --en .     → lo pone en la raíz del proyecto, para probarlo en el navegador
//
// Los archivos pesan ~255 MB: NO van en el repositorio (GitHub no los aceptaría y el repo es público).
// Se bajan al construir el APK, desde sus orígenes oficiales, y se VERIFICAN con una huella fija (SHA-256 o SHA-512):
// si algo cambió o vino alterado, el script se detiene y no se arma el APK.
// Lo bajado queda en .cache-voz/ para no repetir la descarga.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const aqui = process.argv.includes('--en') ? path.resolve(raiz, process.argv[process.argv.indexOf('--en') + 1] || '.') : path.join(raiz, 'www');
const cache = path.join(raiz, '.cache-voz');

// ---- Modelo: onnx-community/whisper-small en Hugging Face, versión fija ----
const REVISION = '36050c46d777d46dc4b5f43f6d90574fc38f8732';
const MODELO = `https://huggingface.co/onnx-community/whisper-small/resolve/${REVISION}/`;
const ARCHIVOS_MODELO = {
  'config.json': '457854d452f17661e197d74aee12b8e74fb75ba30ebfaa7426d0d61ea1e08a18',
  'generation_config.json': 'f538b28220c6a6d6f1af1458d4141cacb4ef4963df3de98a19490440c412ddf0',
  'preprocessor_config.json': 'a6a76d28c93edb273669eb9e0b0636a2bddbb1272c3261e47b7ca6dfdbac1b8d',
  'tokenizer.json': '27fc476bfe7f17299480be2273fc0608e4d5a99aba2ab5dec5374b4482d1a566',
  'tokenizer_config.json': '2a4c4281cf9f51ac6ccc406fdc711a087afe6530f671fa7b80953edc498275ce',
  'added_tokens.json': '9715fd2243b6f06a5858b5e32950d2853f73dd5bc201aafcf76f5082a2d8acd1',
  'special_tokens_map.json': 'e67ae3a0aaa99abcd9f187138e12db1f65c16a14761c50ef10eef2c174a7a691',
  'vocab.json': '50d6a919f0a0601d56a04eb583c780d18553aa388254ba3158eb6a00f13e2c1a',
  'merges.txt': '2df2990a395e35e8dfbc7511e08c12d56018d8d04691e0133e5d63b21e154dc6',
  'normalizer.json': 'bf1c507dc8724ca9cf9903640dacfb69dae2f00edee4f21ceba106a7392f26dd',
  'onnx/encoder_model_quantized.onnx': 'a43a83f3c5361cd591cfa7c36f14b43cf7cb22f47a415cc14a8d557be800fa92',
  'onnx/decoder_model_merged_quantized.onnx': 'ec07c3cbb64172c39791e26ee870a65ac22b458c36722bfe2776b3dbf741e0c9',
};

// ---- Librería y motor (paquetes de npm, versión fija, con su huella oficial) ----
const PAQUETES = [
  { nombre: '@huggingface/transformers', version: '4.3.2', integrity: 'sha512-V3+dqf3iWlRYJ9I9GreM3zGQd0lAXnnoPeddmkOQYWAEE4l/+Fi6p7tx/qVUJlKQgLXGim2W76rTOzz+eC0i7g==',
    copiar: { 'dist/transformers.min.js': 'vendor/transformers.min.js' } },
  { nombre: 'onnxruntime-web', version: '1.31.0-dev.20260914-8d85527a0', integrity: 'sha512-Iy7rtadoBgxS/LLvDr3QW38DB1PNXRnr0GJMcL0TAt7c9qjgVQl83UlGCVyeAnK2InpmW8Uc3PL8XIuqtDeF6g==',
    copiar: { 'dist/ort-wasm-simd-threaded.asyncify.mjs': 'vendor/ort/ort-wasm-simd-threaded.asyncify.mjs', 'dist/ort-wasm-simd-threaded.asyncify.wasm': 'vendor/ort/ort-wasm-simd-threaded.asyncify.wasm' } },
];

const hash = (ruta, algo) => new Promise((ok, mal) => {
  const h = crypto.createHash(algo); const s = fs.createReadStream(ruta);
  s.on('data', d => h.update(d)); s.on('error', mal); s.on('end', () => ok(h.digest()));
});

async function bajar(url, destino, tamanoOpcional) {
  if (fs.existsSync(destino)) return;
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  const parcial = destino + '.parcial';
  for (let intento = 1; ; intento++) {
    try {
      const r = await fetch(url, { redirect: 'follow' });
      if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
      const flujo = fs.createWriteStream(parcial);
      let n = 0;
      for await (const trozo of r.body) { flujo.write(trozo); n += trozo.length; }
      await new Promise((ok, mal) => flujo.end(e => (e ? mal(e) : ok())));
      fs.renameSync(parcial, destino);
      return;
    } catch (e) {
      if (intento >= 3) throw new Error(`No se pudo bajar ${url}: ${e.message}`);
      console.log(`  reintentando (${intento}) ${path.basename(destino)}…`);
    }
  }
}

// Extrae del .tgz solo los archivos pedidos (sin depender de que el sistema tenga "tar")
function sacarDeTgz(tgz, quieres) {
  const tar = zlib.gunzipSync(fs.readFileSync(tgz));
  const out = new Map();
  let pos = 0;
  while (pos + 512 <= tar.length) {
    const cab = tar.subarray(pos, pos + 512);
    if (cab.every(b => b === 0)) break;
    const nombre = cab.subarray(0, 100).toString('utf8').replace(/\0.*$/, '');
    const tamano = parseInt(cab.subarray(124, 136).toString('utf8').replace(/\0.*$/, '').trim() || '0', 8);
    const rel = nombre.replace(/^package\//, '');
    if (quieres.includes(rel)) out.set(rel, Buffer.from(tar.subarray(pos + 512, pos + 512 + tamano)));
    pos += 512 + Math.ceil(tamano / 512) * 512;
  }
  return out;
}

async function main() {
  console.log(`Voz incluida → ${path.relative(raiz, aqui) || '.'}`);
  fs.mkdirSync(cache, { recursive: true });

  // 1) Modelo
  for (const [arch, esperado] of Object.entries(ARCHIVOS_MODELO)) {
    const dest = path.join(cache, 'modelo', arch);
    await bajar(MODELO + arch, dest);
    const real = (await hash(dest, 'sha256')).toString('hex');
    if (real !== esperado) { fs.rmSync(dest, { force: true }); throw new Error(`La huella de ${arch} no coincide (${real}). No se usa.`); }
    const fin = path.join(aqui, 'modelos', 'whisper-small', arch);
    fs.mkdirSync(path.dirname(fin), { recursive: true });
    fs.copyFileSync(dest, fin);
  }

  // 2) Librería y motor
  for (const p of PAQUETES) {
    const nombreArchivo = `${p.nombre.replace('@', '').replace('/', '-')}-${p.version}.tgz`;
    const tgz = path.join(cache, 'npm', nombreArchivo);
    await bajar(`https://registry.npmjs.org/${p.nombre}/-/${p.nombre.split('/').pop()}-${p.version}.tgz`, tgz);
    const real = 'sha512-' + (await hash(tgz, 'sha512')).toString('base64');
    if (real !== p.integrity) { fs.rmSync(tgz, { force: true }); throw new Error(`La huella de ${p.nombre} no coincide. No se usa.`); }
    const sacados = sacarDeTgz(tgz, Object.keys(p.copiar));
    for (const [de, a] of Object.entries(p.copiar)) {
      if (!sacados.has(de)) throw new Error(`${p.nombre} no trae ${de}`);
      const fin = path.join(aqui, a);
      fs.mkdirSync(path.dirname(fin), { recursive: true });
      fs.writeFileSync(fin, sacados.get(de));
    }
  }

  // 3) Aviso para la app: "la voz ya viene incluida"
  const mb = Math.round(Object.entries(ARCHIVOS_MODELO).filter(([a]) => a.endsWith('.onnx')).reduce((s, [a]) => s + fs.statSync(path.join(cache, 'modelo', a)).size, 0) / 1e6);
  fs.writeFileSync(path.join(aqui, 'modelos', 'voz-incluida.json'), JSON.stringify({ modelo: 'whisper-small', dtype: 'q8', revision: REVISION, mb }) + '\n');
  console.log(`Listo: voz incluida (${mb} MB de modelo, sin internet).`);
}

main().catch(e => { console.error('ERROR:', e.message); process.exit(1); });
