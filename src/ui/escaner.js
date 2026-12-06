// Escáner de código de barras con la cámara. Usa el lector que trae el celular (BarcodeDetector):
// funciona sin internet y sin bajar nada. Donde no existe, se escribe el código a mano
// (o se usa un lector USB/Bluetooth, que "escribe" el código en la caja de texto).
(function (root) {
  'use strict';

  // Un mismo producto puede venir como EAN-13 (7751271001234) o UPC-A (12 dígitos, sin el 0 inicial)
  function normalizar(codigo) {
    const d = String(codigo || '').replace(/\D/g, '');
    if (!d) return '';
    return d.length < 13 && d.length >= 11 ? d.padStart(13, '0') : d;
  }

  // Busca el producto con ese código en la lista (o en el catálogo de gaseosas)
  function buscar(codigo, productos) {
    const n = normalizar(codigo);
    if (!n) return null;
    return (productos || []).find(p => p.barcode && normalizar(p.barcode) === n) || null;
  }

  const FORMATOS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'];
  let detector = null;
  async function soportado() {
    if (!('BarcodeDetector' in root)) return false;
    try {
      const f = await root.BarcodeDetector.getSupportedFormats();
      return FORMATOS.some(x => f.includes(x));
    } catch (e) { return false; }
  }

  // Enciende la cámara trasera dentro de <video> y llama alLeer(codigo) por cada código nuevo.
  // Devuelve una función para apagarla.
  async function abrir(video, alLeer) {
    const formatos = (await root.BarcodeDetector.getSupportedFormats()).filter(x => FORMATOS.includes(x));
    detector = detector || new root.BarcodeDetector({ formats: formatos });
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
    video.srcObject = stream;
    video.setAttribute('playsinline', '');
    video.muted = true;
    await video.play();
    let vivo = true, ultimo = '', cuando = 0;
    (async function mirar() {
      while (vivo) {
        try {
          if (video.readyState >= 2) {
            const r = await detector.detect(video);
            const c = r[0] && normalizar(r[0].rawValue);
            // el mismo código seguido cuenta una vez; para sumar otro igual, se aparta y se vuelve a enfocar
            if (c && (c !== ultimo || Date.now() - cuando > 1800)) { ultimo = c; cuando = Date.now(); alLeer(c); }
            else if (c) cuando = Date.now();
          }
        } catch (e) { /* cuadro borroso: se sigue mirando */ }
        await new Promise(ok => setTimeout(ok, 120));
      }
    })();
    return () => { vivo = false; stream.getTracks().forEach(t => t.stop()); video.srcObject = null; };
  }

  // Pitido corto al leer (sin archivos de audio)
  function pitido() {
    try {
      const AC = root.AudioContext || root.webkitAudioContext;
      const ctx = new AC(); const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = 1500; g.gain.value = 0.08; o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.08); o.onended = () => ctx.close();
    } catch (e) { /* sin sonido no pasa nada */ }
    if (navigator.vibrate) navigator.vibrate(40);
  }

  const api = { normalizar, buscar, soportado, abrir, pitido };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CaseritoEscaner = api;
})(typeof window !== 'undefined' ? window : globalThis);
