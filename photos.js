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

export async function caricaFoto(file, cartella, onProgress) {
  const src = await decode(file);
  const big = resize(src, 2048);
  src.close?.();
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

/* Le figure delle lettere: persone già ritagliate (PNG con lo sfondo trasparente).
   Si tolgono i margini vuoti e se ne fanno due versioni: col bordo bianco da adesivo (esce dalla busta)
   e senza (sfuma nello sfondo). */
const FIGURA = 760, BORDO = 11;
export async function preparaFigura(file, bordo = BORDO, largo = FIGURA) {
  const src = await decode(file);
  const c = resize(src, 1100);
  src.close?.();
  const { width: w, height: h } = c;
  const px = c.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1, vuoti = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * 4 + 3] < 24) { vuoti++; continue; }
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0 || vuoti < w * h * 0.04) {
    throw Object.assign(new Error('Questa foto ha ancora lo sfondo: serve la persona ritagliata'), { code: 'sfondo' });
  }
  const pw = x1 - x0 + 1, ph = y1 - y0 + 1;
  const k = Math.min(1, largo / pw);
  const fw = Math.round(pw * k), fh = Math.round(ph * k);
  const tela = () => Object.assign(document.createElement('canvas'), { width: fw + bordo * 2, height: fh + bordo });
  const persona = tela();
  let ctx = persona.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(c, x0, y0, pw, ph, bordo, bordo, fw, fh);
  // dov'è la testa (0 = tutta a sinistra, 1 = a destra): serve per metterla al centro della busta
  let somma = 0, n = 0;
  for (let y = y0; y < y0 + ph * 0.28; y++) {
    for (let x = x0; x <= x1; x++) if (px[(y * w + x) * 4 + 3] > 128) { somma += x - x0; n++; }
  }
  const testa = n ? Math.round((somma / n / pw) * 100) / 100 : 0.5;
  // in basso è tagliata dritta (mezzo busto) o finisce con piedi e ruote? Nel secondo caso può stare in piedi su un bordo
  let sotto = 0;
  const yb = Math.max(y0, Math.round(y1 - ph * 0.01));
  for (let x = x0; x <= x1; x++) if (px[(yb * w + x) * 4 + 3] > 128) sotto++;
  const intera = sotto / pw < 0.35;
  if (!bordo) return { tela: persona, pura: persona, testa, intera };
  const sagoma = tela();
  ctx = sagoma.getContext('2d');
  ctx.drawImage(persona, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#fffdf9';
  ctx.fillRect(0, 0, sagoma.width, sagoma.height);
  const out = tela();
  ctx = out.getContext('2d');
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    ctx.drawImage(sagoma, Math.cos(a) * bordo, Math.sin(a) * bordo);
  }
  ctx.drawImage(persona, 0, 0);
  return { tela: out, pura: persona, testa, intera };
}

async function caricaTela(c, onProgress) {
  // dove il formato webp non c'è (iPhone) il browser salva da solo in png: la trasparenza resta in tutti e due
  const blob = await new Promise((resolve, reject) => {
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('Foto non leggibile'))), 'image/webp', 0.9);
  });
  const path = `figure/${store.newId()}.${blob.type === 'image/webp' ? 'webp' : 'png'}`;
  return { url: await store.uploadBlob(blob, path, onProgress), path };
}
export async function caricaFigura(file, onProgress, { bordo = BORDO, largo = FIGURA, pura: due = bordo > 0 } = {}) {
  const { tela, pura, testa, intera } = await preparaFigura(file, bordo, largo);
  const f = { ...await caricaTela(tela, (x) => onProgress?.(due ? x / 2 : x)), w: tela.width, h: tela.height, testa, intera };
  if (due) f.pura = await caricaTela(pura, (x) => onProgress?.(0.5 + x / 2));
  return f;
}

export function eliminaFoto(f) {
  if (!f) return;
  store.deleteFile(f.path);
  store.deleteFile(f.thumbPath);
  if (f.pura) store.deleteFile(f.pura.path);
}
