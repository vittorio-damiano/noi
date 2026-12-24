// Il nome del viaggio che passa dietro le persone della copertina.
// Qui: trovare le persone nella foto, misurare il nome e scegliere a che altezza metterlo.
const SERIF = 'ui-serif, "New York", "Iowan Old Style", Palatino, Georgia, serif'; // come --serif in styles.css
const STRETTA = 0.03; // spazio tolto fra le lettere
export const RIGA = 0.92; // interlinea del nome su due righe

const tela = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });

/* ───────── misure del nome ───────── */
let penna;
function misura(testo) {
  penna ||= tela(8, 8).getContext('2d');
  penna.font = `400 100px ${SERIF}`;
  return penna.measureText(testo);
}
const largo = (testo) => misura(testo).width / 100 - [...testo].length * STRETTA; // in "em"

// la parola più lunga, in em: serve a rimpicciolire i nomi che uscirebbero dallo schermo
export const parolaLunga = (testo) => Math.max(1, ...String(testo).split(/\s+/).map(largo)) * 1.02;

// righe, grandezza (parte della larghezza dello schermo) e, in em dalla base dell'ultima riga:
// su = dove comincia il blocco, alto = dove arrivano davvero le lettere (cambia da un carattere all'altro)
export function misuraNome(testo) {
  const nome = String(testo).trim() || ' ', parole = nome.split(/\s+/);
  let righe = [nome], corpo = Math.min(0.3, 0.9 / largo(nome));
  if (corpo < 0.16 && parole.length > 1) {
    const modi = parole.slice(1).map((_, i) => [parole.slice(0, i + 1).join(' '), parole.slice(i + 1).join(' ')]);
    righe = modi.reduce((a, b) => (Math.max(...b.map(largo)) < Math.max(...a.map(largo)) ? b : a));
    corpo = Math.min(0.24, 0.9 / Math.max(...righe.map(largo)));
  }
  const m = misura(nome), A = m.fontBoundingBoxAscent / 100, D = m.fontBoundingBoxDescent / 100;
  const altre = (righe.length - 1) * RIGA;
  return { righe, corpo, su: (RIGA - (A + D)) / 2 + A + altre, alto: misura(righe[0]).actualBoundingBoxAscent / 100 + altre };
}

/* ───────── trovare le persone ───────── */
function passata(lavoro, foto, lato, onStato) {
  const W = foto.width, H = foto.height, k = lato / Math.min(W, H);
  const w = Math.round((W * k) / 32) * 32, h = Math.round((H * k) / 32) * 32;
  const c = tela(w, h), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  x.drawImage(foto, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h);
  return new Promise((resolve, reject) => {
    let orologio;
    const aspetta = () => { clearTimeout(orologio); orologio = setTimeout(() => reject(new Error('Ci mette troppo')), 45000); };
    lavoro.onerror = (e) => { clearTimeout(orologio); reject(new Error(e.message || 'Ritaglio non partito')); };
    lavoro.onmessage = ({ data }) => {
      aspetta();
      if (data.scaricato) onStato?.({ scaricato: data.scaricato });
      if (data.lavoro) onStato?.({ lavoro: true });
      if (data.errore) { clearTimeout(orologio); reject(new Error(data.errore)); }
      if (data.sagoma) {
        clearTimeout(orologio);
        // toglie l'alone quasi trasparente attorno ai capelli
        for (let i = 0; i < w * h; i++) d.data[i * 4 + 3] = Math.max(0, Math.min(1, (data.sagoma[i] - 0.12) / 0.78)) * 255;
        x.putImageData(d, 0, 0);
        resolve(c);
      }
    };
    aspetta();
    lavoro.postMessage({ px: d.data, w, h });
  });
}

// Le persone ritagliate, su una tela grande quanto la foto (così combaciano sempre).
// Due passate: una vede meglio l'insieme, l'altra i dettagli dei capelli.
export async function ritaglia(foto, onStato) {
  const lavoro = new Worker(new URL(`taglio-lavoro.js${new URL(import.meta.url).search}`, import.meta.url), { type: 'module' });
  try {
    const out = tela(foto.width, foto.height), x = out.getContext('2d');
    x.imageSmoothingQuality = 'high';
    for (const lato of [448, 640]) x.drawImage(await passata(lavoro, foto, lato, onStato), 0, 0, out.width, out.height);
    x.globalCompositeOperation = 'source-in';
    x.drawImage(foto, 0, 0);
    return out;
  } finally {
    lavoro.terminate();
  }
}

/* ───────── a che altezza va il nome ───────── */
// vista = { w, h, alto }: misure della copertina sullo schermo e dove finiscono i pulsanti in cima.
// Se ci sono persone il nome passa sempre dietro di loro: quando sopra le teste manca lo spazio, la foto
// scende un po' e la sua cima si allunga sfumata (come fa l'iPhone con gli sfondi).
// Risultato: y = base dell'ultima riga e giu = quanto scende la foto (parti dell'altezza della foto),
// rid = quanto si rimpicciolisce il nome, min e max = fin dove si può spostare a mano. null se non c'è nessuno.
export function posto(ritaglio, testo, vista) {
  const { w, h, alto } = vista, k = Math.max(w / ritaglio.width, h / ritaglio.height);
  const F = Math.round(ritaglio.height * k), L = ritaglio.width * k, sopra = (h - F) / 2; // sopra: dove inizia la foto se non scende
  const m = tela(w, F), mx = m.getContext('2d', { willReadFrequently: true });
  mx.drawImage(ritaglio, (w - L) / 2, 0, L, F);
  const M = mx.getImageData(0, 0, m.width, F).data;
  let pieni = 0;
  for (let i = 3; i < M.length; i += 16) if (M[i] > 128) pieni++;
  if (pieni / (M.length / 16) < 0.015) return null;
  const { righe, corpo, alto: lettere } = misuraNome(testo), basso = h * 0.7;
  let scelta;
  for (const rid of [1, 0.92, 0.84, 0.76]) {
    const fs = corpo * rid * w, cima = alto + lettere * fs; // la base più alta possibile sullo schermo, sotto i pulsanti
    const prove = copertura(M, m.width, F, righe.at(-1), fs);
    for (const p of prove) {
      const giu = Math.max(0, cima - (p.b + sopra));
      if (giu > h * 0.32 || p.b + sopra > basso) continue;
      const costo = (giu / h) * 1.6 + (1 - rid) * 0.9 + Math.abs(p.tot - 0.17) * 2.2
        + Math.max(0, p.peggio - 0.6) * 3 + (p.tot < 0.05 ? 0.6 : 0);
      if (!scelta || costo < scelta.costo) scelta = { costo, rid, giu, b: p.b, cima, prove };
    }
  }
  if (!scelta) return null;
  const { rid, giu, b, cima, prove } = scelta;
  const fondo = Math.min(basso, sopra + giu + (prove.find((p) => p.b > b && p.tot > 0.5)?.b ?? F)) - sopra - giu;
  return { y: b / F, rid, giu: giu / F, min: Math.min(b, cima - sopra - giu) / F, max: Math.max(b, fondo) / F };
}

// quanta parte del nome, e della lettera messa peggio, finisce dietro le persone alle varie altezze della foto
function copertura(M, w, h, testo, fs) {
  const A = Math.ceil(fs * 1.6), base = Math.ceil(fs * 1.15);
  const x = tela(w, A).getContext('2d', { willReadFrequently: true });
  x.font = `400 ${fs}px ${SERIF}`;
  if ('letterSpacing' in x) x.letterSpacing = `${-STRETTA * fs}px`;
  const lettere = [...testo], x0 = (w - x.measureText(testo).width) / 2;
  x.fillText(testo, x0, base);
  const G = x.getImageData(0, 0, w, A).data;
  const fine = lettere.map((_, i) => x0 + x.measureText(lettere.slice(0, i + 1).join('')).width);
  const area = lettere.map(() => 0), punti = [];
  for (let y = 0; y < A; y += 2) for (let i = 0; i < w; i += 2) {
    if (G[(y * w + i) * 4 + 3] < 128) continue;
    let l = fine.findIndex((f) => i < f);
    if (l < 0) l = lettere.length - 1;
    punti.push([i, y - base, l]);
    area[l]++;
  }
  const prove = [];
  for (let b = 0; b < h; b += 4) {
    const cop = lettere.map(() => 0);
    let tot = 0;
    for (const [px, py, l] of punti) {
      const y = b + py;
      if (y >= 0 && y < h && M[(y * w + px) * 4 + 3] > 128) { cop[l]++; tot++; }
    }
    prove.push({ b, tot: tot / Math.max(1, punti.length), peggio: Math.max(...cop.map((c, i) => (area[i] > 6 ? c / area[i] : 0))) });
  }
  return prove;
}

// Da salvare basta la fascia dove può passare il nome: il resto del ritaglio si cancella e il file pesa molto meno
export function fascia(ritaglio, { max, rid }, testo, vista) {
  const c = tela(ritaglio.width, ritaglio.height), x = c.getContext('2d');
  const k = Math.max(vista.w / c.width, vista.h / c.height), fs = (misuraNome(testo).corpo * rid * vista.w) / k;
  x.drawImage(ritaglio, 0, 0);
  const sotto = Math.ceil(max * c.height + fs * 1.1);
  if (sotto < c.height) x.clearRect(0, sotto, c.width, c.height - sotto);
  return c;
}
