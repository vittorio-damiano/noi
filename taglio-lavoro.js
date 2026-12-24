// Il lavoro pesante del ritaglio, fuori dalla pagina: così l'app non si blocca e alla fine la memoria si libera.
// Strumento: MODNet (licenza Apache 2.0), versioni fissate. La foto resta sul telefono: qui si scarica soltanto lo strumento.
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
const MODELLO = 'https://huggingface.co/Xenova/modnet/resolve/fa2fa546052fba4c08921230a26cc69a333fca12/onnx/model.onnx';
const PESO = 25888640;

// si scarica una volta sola, poi resta salvato sul telefono
async function modello() {
  const cassetto = await self.caches?.open('ritaglio').catch(() => null);
  const salvato = await cassetto?.match(MODELLO).catch(() => null);
  if (salvato) {
    const dati = new Uint8Array(await salvato.arrayBuffer());
    if (dati.length === PESO) return dati;
  }
  const r = await fetch(MODELLO);
  if (!r.ok) throw new Error(`Strumento non scaricato (${r.status})`);
  const dati = new Uint8Array(PESO), lettore = r.body.getReader();
  let n = 0;
  for (;;) {
    const { done, value } = await lettore.read();
    if (done) break;
    if (n + value.length > PESO) throw new Error('Strumento diverso dal previsto');
    dati.set(value, n);
    n += value.length;
    postMessage({ scaricato: n / PESO });
  }
  if (n !== PESO) throw new Error('Scaricamento interrotto');
  await cassetto?.put(MODELLO, new Response(dati)).catch(() => {});
  return dati;
}

let pronto;
const avvia = () => (pronto ||= (async () => {
  const [ort, dati] = await Promise.all([import(`${ORT}ort.wasm.min.mjs`), modello()]);
  ort.env.wasm.wasmPaths = ORT;
  ort.env.wasm.numThreads = 1;
  return { ort, s: await ort.InferenceSession.create(dati, { executionProviders: ['wasm'] }) };
})());

self.onmessage = async ({ data: { px, w, h } }) => {
  try {
    const { ort, s } = await avvia();
    postMessage({ lavoro: true });
    const f = new Float32Array(3 * w * h), n = w * h;
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) f[j * n + i] = px[i * 4 + j] / 127.5 - 1;
    const esito = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, h, w]) });
    const a = new Float32Array(esito[s.outputNames[0]].data);
    postMessage({ sagoma: a }, [a.buffer]);
  } catch (e) {
    postMessage({ errore: String(e?.message || e) });
  }
};
