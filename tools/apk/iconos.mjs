// Arma las imágenes base del ícono y la pantalla de inicio a partir de icon.svg.
// Luego: npx @capacitor/assets generate --android
import sharp from 'sharp';
import fs from 'node:fs';
const svg = fs.readFileSync('icon.svg', 'utf8');
const dibujo = svg.replace(/<rect width="64" height="64" rx="14" fill="#0b6e4f"\/>/, '');   // sin el fondo verde
const verde = '#0b6e4f';
// ícono completo (Android viejo)
await sharp(Buffer.from(svg.replace('rx="14"', 'rx="0"')), { density: 1200 }).resize(1024, 1024).png().toFile('assets/icon-only.png');
// ícono adaptable: la tienda al centro (zona segura ~66 %) sobre fondo verde
const tienda = await sharp(Buffer.from(dibujo.replace('viewBox="0 0 64 64"', 'viewBox="6 6 52 52"')), { density: 1200 }).resize(640, 640).png().toBuffer();
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: tienda, gravity: 'center' }]).png().toFile('assets/icon-foreground.png');
await sharp({ create: { width: 1024, height: 1024, channels: 3, background: verde } }).png().toFile('assets/icon-background.png');
// pantalla de inicio
const chica = await sharp(Buffer.from(svg), { density: 1200 }).resize(600, 600).png().toBuffer();
for (const f of ['splash.png', 'splash-dark.png'])
  await sharp({ create: { width: 2732, height: 2732, channels: 3, background: '#f3f4f0' } }).composite([{ input: chica, gravity: 'center' }]).png().toFile('assets/' + f);
console.log('listo');

// Copia a android/ con los tamaños de Android (se escribe con fs: las rutas largas de Windows rompen a libvips)
import path from 'node:path';
const RES = 'android/app/src/main/res';
if (fs.existsSync(RES)) {
  const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  const fondoVerde = await sharp('assets/icon-background.png').toBuffer();
  const frente = await sharp('assets/icon-foreground.png').toBuffer();
  const completo = await sharp({ create: { width: 1024, height: 1024, channels: 3, background: verde } }).composite([{ input: frente }]).png().toBuffer();
  const circulo = Buffer.from('<svg width="1024" height="1024"><circle cx="512" cy="512" r="512"/></svg>');
  const redondo = await sharp(completo).composite([{ input: circulo, blend: 'dest-in' }]).png().toBuffer();
  for (const [d, k] of Object.entries(dens)) {
    const dir = path.join(RES, 'mipmap-' + d);
    const n = Math.round(48 * k), f = Math.round(108 * k);
    fs.writeFileSync(path.join(dir, 'ic_launcher.png'), await sharp(completo).resize(n, n).png().toBuffer());
    fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), await sharp(redondo).resize(n, n).png().toBuffer());
    fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), await sharp(frente).resize(f, f).png().toBuffer());
  }
  fs.writeFileSync(path.join(RES, 'values/ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${verde}</color>\n</resources>\n`);
  // pantallas de inicio: mismo tamaño que las que trae la plantilla
  for (const d of fs.readdirSync(RES).filter(x => x.startsWith('drawable'))) {
    const f = path.join(RES, d, 'splash.png');
    if (!fs.existsSync(f)) continue;
    const { width, height } = await sharp(fs.readFileSync(f)).metadata();
    const lado = Math.round(Math.min(width, height) * 0.35);
    const logo = await sharp(Buffer.from(svg), { density: 1200 }).resize(lado, lado).png().toBuffer();
    fs.writeFileSync(f, await sharp({ create: { width, height, channels: 3, background: '#f3f4f0' } }).composite([{ input: logo, gravity: 'center' }]).png().toBuffer());
  }
  console.log('íconos y pantallas de inicio copiados a android/');
}
