// Reconocedor de voz Whisper (el de Orb) dentro del celular: graba, y el hilo src/ui/whisper-worker.js transcribe.
// La voz nunca sale del celular. El modelo (250–410 MB según el celular) se baja una sola vez.
(function (root) {
  'use strict';
  const MARCA = 'caserito_whisper';          // guarda qué versión del modelo ya se bajó completa
  // Con tarjeta gráfica (WebGPU) tarda 2–3 s por venta; solo con el procesador, bastante más.
  // Medido en PC con las 5 frases de prueba: WebGPU 2–3 s, procesador 12–19 s.
  const CONF = {
    gpu16: { device: 'webgpu', dtype: { encoder_model: 'fp16', decoder_model_merged: 'q4' }, mb: 410, rapido: true },
    gpu: { device: 'webgpu', dtype: { encoder_model: 'q4', decoder_model_merged: 'q4' }, mb: 300, rapido: true },
    cpu: { device: 'wasm', dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' }, mb: 250, rapido: false },
  };
  let elegida = root.navigator.gpu ? 'gpu16' : 'cpu';
  // En el APK la voz ya viene dentro de la app (modelos/voz-incluida.json, ver tools/apk/incluir-voz.mjs):
  // no se baja nada y siempre se usa el procesador (el modelo incluido es el de CPU, ~250 MB).
  // Solo se busca dentro del APK (o con ?vozlocal=1 para probar): en la web no existe y daría un error 404.
  const enApk = !!(root.Capacitor && root.Capacitor.isNativePlatform && root.Capacitor.isNativePlatform());
  const buscarIncluida = (enApk || /[?&]vozlocal=1/.test(root.location.search))
    ? fetch(new URL('modelos/voz-incluida.json', root.document.baseURI).href, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null)
    : Promise.resolve(null);
  let incluida = null;
  const listaConf = (async () => {
    incluida = await buscarIncluida;
    if (incluida) { elegida = 'cpu'; CONF.cpu.mb = incluida.mb; return CONF.cpu; }
    try {
      const a = root.navigator.gpu && await root.navigator.gpu.requestAdapter();
      elegida = !a ? 'cpu' : a.features.has('shader-f16') ? 'gpu16' : 'gpu';
    } catch (e) { elegida = 'cpu'; }
    return CONF[elegida];
  })();
  const conf = () => CONF[elegida];
  let worker = null, nId = 0;
  const pendientes = new Map();
  const oyentes = new Set();                 // avisos de progreso de la descarga

  const soportado = () => !!(root.Worker && root.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (root.AudioContext || root.webkitAudioContext));
  const descargado = () => !!incluida || localStorage.getItem(MARCA) === elegida;

  // Ruta del hilo relativa a este archivo (funciona en GitHub Pages y en local)
  const URL_HILO = document.currentScript ? new URL('whisper-worker.js', document.currentScript.src).href : 'src/ui/whisper-worker.js';
  const confHilo = () => ({ device: conf().device, dtype: conf().dtype, local: !!incluida });

  function hilo() {
    if (worker) return worker;
    worker = new Worker(URL_HILO, { type: 'module' });
    worker.onmessage = e => {
      const m = e.data;
      if (m.tipo === 'listo') localStorage.setItem(MARCA, elegida);
      if (m.tipo === 'error' && elegida !== 'cpu') {
        // Si la tarjeta gráfica falla al abrir el modelo, el siguiente intento usa solo el procesador
        elegida = 'cpu'; worker.terminate(); worker = null;
      }
      if (m.id != null && pendientes.has(m.id)) {
        const { ok, mal } = pendientes.get(m.id); pendientes.delete(m.id);
        m.tipo === 'error' ? mal(new Error(m.mensaje)) : ok(m);
      } else oyentes.forEach(f => f(m));
    };
    worker.onerror = e => oyentes.forEach(f => f({ tipo: 'error', mensaje: e.message || 'No se pudo iniciar el reconocedor' }));
    return worker;
  }

  // Baja (la primera vez) o abre el modelo. onAviso recibe {tipo:'progreso', cargado, total} | {tipo:'listo'} | {tipo:'error'}
  function cargar(onAviso) {
    if (onAviso) oyentes.add(onAviso);
    listaConf.then(() => hilo().postMessage({ tipo: 'cargar', conf: confHilo() }));
    return () => onAviso && oyentes.delete(onAviso);
  }

  function transcribir(audio, prompt) {
    const id = ++nId;
    return listaConf.then(() => new Promise((ok, mal) => {
      pendientes.set(id, { ok, mal });
      hilo().postMessage({ tipo: 'transcribir', id, audio, prompt, conf: confHilo() }, [audio.buffer]);
    }));
  }

  // Graba hasta que se llame detener() (o 15 s). Devuelve el audio a 16 kHz mono, como lo pide Whisper.
  async function grabar() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    const rec = new MediaRecorder(stream);
    const partes = [];
    rec.ondataavailable = e => e.data.size && partes.push(e.data);
    let tope;
    // al parar (por el botón o por el tope de 15 s) se suelta el micrófono
    const terminado = new Promise(ok => { rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); ok(); }; });
    rec.start();
    tope = setTimeout(() => rec.state === 'recording' && rec.stop(), 15000);
    return {
      terminado,
      async detener() {
        clearTimeout(tope);
        if (rec.state === 'recording') rec.stop();
        await terminado;
        const AC = root.AudioContext || root.webkitAudioContext;
        const ctx = new AC({ sampleRate: 16000 });
        try {
          const buf = await ctx.decodeAudioData(await new Blob(partes, { type: rec.mimeType }).arrayBuffer());
          return new Float32Array(buf.getChannelData(0));
        } finally { ctx.close(); }
      },
    };
  }

  // ¿Hay voz o solo silencio? (Whisper inventa frases con el silencio)
  function hayVoz(audio) {
    let s = 0;
    for (let i = 0; i < audio.length; i++) s += audio[i] * audio[i];
    return audio.length > 16000 * 0.4 && Math.sqrt(s / audio.length) > 0.004;
  }

  // Lista de productos para el "prompt inicial": primero lo que más se vende. Whisper solo lee ~180 fichas.
  function armarPrompt(productos, populares, intro) {
    const pop = populares || {};
    const vistos = new Set(), nombres = [];
    const lista = [...productos].sort((a, b) => (pop[b.id] || 0) - (pop[a.id] || 0));
    for (const p of lista) {
      for (const n of [p.brand, p.name]) {
        const limpio = String(n || '').replace(/\(.*?\)/g, '').trim();
        const k = limpio.toLowerCase();
        if (limpio && !vistos.has(k)) { vistos.add(k); nombres.push(limpio); }
      }
    }
    return ((intro || 'Venta en la bodega') + ': ' + nombres.join(', ')).slice(0, 520) + '. Yape, Plin, fiado, efectivo.';
  }

  root.CaseritoWhisper = { soportado, descargado, cargar, transcribir, grabar, hayVoz, armarPrompt, conf, listaConf };
})(window);
