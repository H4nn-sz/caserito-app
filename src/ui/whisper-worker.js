// Whisper small dentro del celular (el mismo modelo que Orb), en un hilo aparte para no trabar la pantalla.
// Como en Orb, antes de escuchar se le pasa la lista de productos de la tienda ("prompt inicial"):
// así escribe "Inca Kola" y no "única cola".
// Dos orígenes para la librería y el modelo:
//  - web: se bajan de internet una vez (jsdelivr y Hugging Face) y quedan en el caché del navegador;
//  - APK: ya vienen dentro de la app (carpetas vendor/ y modelos/, ver tools/apk/incluir-voz.mjs): sin internet y sin descargas.
const LIBRERIA_WEB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
const MODELO_WEB = 'onnx-community/whisper-small';
let lib = null;
const libreria = local => (lib = lib || import(local ? new URL('../../vendor/transformers.min.js', import.meta.url).href : LIBRERIA_WEB));

let cargando = null, processor, tok, model, T;

// conf = { device: 'webgpu' | 'wasm', dtype, local? } lo elige src/ui/whisper.js según el celular
function cargar(conf) {
  if (!cargando) cargando = (async () => {
    const { AutoProcessor, AutoTokenizer, WhisperForConditionalGeneration, env } = await libreria(conf.local);
    let MODELO = MODELO_WEB;
    if (conf.local) {
      // En un hilo aparte la librería no lee "modelos locales", pero sí funciona si el "servidor" de modelos
      // es la carpeta modelos/ de la propia app: así nada sale a internet.
      env.allowLocalModels = false;
      env.allowRemoteModels = true;
      env.remoteHost = new URL('../../modelos/', import.meta.url).href;
      env.remotePathTemplate = '{model}/';
      env.useBrowserCache = false;
      env.backends.onnx.wasm.wasmPaths = new URL('../../vendor/ort/', import.meta.url).href;
      MODELO = 'whisper-small';
    } else env.allowLocalModels = false;
    const progreso = p => { if (p.status === 'progress') postMessage({ tipo: 'progreso', archivo: p.file, cargado: p.loaded, total: p.total }); };
    processor = await AutoProcessor.from_pretrained(MODELO, { progress_callback: progreso });
    tok = await AutoTokenizer.from_pretrained(MODELO, { progress_callback: progreso });
    model = await WhisperForConditionalGeneration.from_pretrained(MODELO, { device: conf.device, dtype: conf.dtype, progress_callback: progreso });
    const id = t => tok.convert_tokens_to_ids(t);
    T = { prev: id('<|startofprev|>'), sot: id('<|startoftranscript|>'), es: id('<|es|>'), tr: id('<|transcribe|>'), nots: id('<|notimestamps|>') };
    postMessage({ tipo: 'listo' });
  })().catch(err => { cargando = null; throw err; });
  return cargando;
}

// Frases que Whisper inventa cuando casi no hay voz
const ALUCINACIONES = /subt[ií]tulos|amara\.org|gracias por ver|suscr[ií]bete|^\W*$/i;

async function transcribir(audio, prompt, conf) {
  await cargar(conf);
  const t0 = performance.now();
  const { input_features } = await processor(audio);
  // Whisper acepta hasta ~224 fichas de contexto previo: se deja margen
  const previo = prompt ? tok.encode(' ' + prompt, { add_special_tokens: false }).slice(0, 180) : [];
  const inicio = [...(previo.length ? [T.prev, ...previo] : []), T.sot, T.es, T.tr, T.nots];
  const out = await model.generate({ inputs: input_features, decoder_input_ids: inicio, max_new_tokens: 96 });
  const ids = Array.from(out[0].data ?? out.tolist()[0]).map(Number).slice(inicio.length);
  let texto = tok.decode(ids, { skip_special_tokens: true }).trim();
  if (ALUCINACIONES.test(texto)) texto = '';
  return { texto, ms: Math.round(performance.now() - t0) };
}

onmessage = async e => {
  const m = e.data;
  try {
    if (m.tipo === 'cargar') await cargar(m.conf);
    else if (m.tipo === 'transcribir') postMessage({ tipo: 'texto', id: m.id, ...(await transcribir(m.audio, m.prompt, m.conf)) });
  } catch (err) {
    postMessage({ tipo: 'error', id: m.id, mensaje: String((err && err.message) || err) });
  }
};
