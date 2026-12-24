// Foto: ridotte sul telefono prima di partire, così si caricano in fretta e pesano poco.
// Per ogni foto si salvano due versioni: grande (2048 px) per vederla bene, piccola (640 px) per le griglie.
import * as store from './store.js';

async function decode(file) {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* si prova con <img> */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } catch {
    throw new Error('Questa foto non si riesce ad aprire');
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
}

function resize(src, max) {
  const w0 = src.naturalWidth || src.width;
  const h0 = src.naturalHeight || src.height;
  const k = Math.min(1, max / Math.max(w0, h0));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w0 * k));
  c.height = Math.max(1, Math.round(h0 * k));
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

const toBlob = (c, q) => new Promise((resolve, reject) => {
  c.toBlob((b) => (b ? resolve(b) : reject(new Error('Foto non leggibile'))), 'image/jpeg', q);
});

// Colore dominante, reso abbastanza scuro da far leggere il testo bianco sopra
export function coloreDa(canvas) {
  const c = document.createElement('canvas');
  c.width = c.height = 12;
  const ctx = c.getContext('2d');
  ctx.drawImage(canvas, 0, 0, 12, 12);
  const d = ctx.getImageData(0, 0, 12, 12).data;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
  const n = d.length / 4;
  let [h, s] = rgbToHsl(r / n, g / n, b / n);
  if (s < 0.08) return '#8a6a5c';
  s = Math.min(0.62, Math.max(0.32, s));
  return hslToHex(h, s, 0.4);
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}

function hslToHex(h, s, l) {
  const f = (n) => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    const v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(v * 255).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

// la foto come verrà salvata (2048 px): il ritaglio delle persone parte da qui, così combacia al millimetro
export async function apriFoto(file) {
  const src = await decode(file);
  const c = resize(src, 2048);
  src.close?.();
  return c;
}

export async function caricaFoto(file, cartella, onProgress) {
  const big = await apriFoto(file);
  const small = resize(big, 640);
  const [bBig, bSmall] = await Promise.all([toBlob(big, 0.82), toBlob(small, 0.78)]);
  const id = store.newId();
  const path = `${cartella}/${id}.jpg`;
  const thumbPath = `${cartella}/${id}_s.jpg`;
  let a = 0, b = 0;
  const tot = bBig.size + bSmall.size;
  const prog = () => onProgress?.((a * bBig.size + b * bSmall.size) / tot);
  const [url, thumb] = await Promise.all([
    store.uploadBlob(bBig, path, (x) => { a = x; prog(); }),
    store.uploadBlob(bSmall, thumbPath, (x) => { b = x; prog(); }),
  ]);
  return { url, thumb, w: big.width, h: big.height, path, thumbPath, colore: coloreDa(small) };
}

// Una alla volta: sul telefono consuma meno memoria
export async function caricaTante(files, cartella, onProgress) {
  const out = [];
  for (let i = 0; i < files.length; i++) {
    out.push(await caricaFoto(files[i], cartella, (x) => onProgress?.((i + x) / files.length, i + 1, files.length)));
  }
  return out;
}

export async function caricaTela(c, onProgress, cartella = 'figure') {
  // dove il formato webp non c'è (iPhone) il browser salva da solo in png: la trasparenza resta in tutti e due
  const blob = await new Promise((resolve, reject) => {
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('Foto non leggibile'))), 'image/webp', 0.9);
  });
  const path = `${cartella}/${store.newId()}.${blob.type === 'image/webp' ? 'webp' : 'png'}`;
  return { url: await store.uploadBlob(blob, path, onProgress), path };
}
// Riprende una foto già caricata. Se è già stata mostrata a schermo, la versione in memoria non ha il permesso
// di essere copiata (Google lo dà solo a chi lo chiede): in quel caso si riscarica.
export async function scaricaFoto(url) {
  const prendi = async (cache) => {
    const r = await fetch(url, { mode: 'cors', cache });
    if (!r.ok) throw new Error(r.status);
    return r.blob();
  };
  try { return await prendi('force-cache'); } catch { return prendi('reload'); }
}

export function eliminaFoto(f) {
  if (!f) return;
  store.deleteFile(f.path);
  store.deleteFile(f.thumbPath);
  if (f.dietro) store.deleteFile(f.dietro.path);
}
