// Copia di sicurezza di My&Vi.
// Crea un file ZIP con: tutte le foto in alta qualità, i dati in formato leggibile (dati.json)
// e una pagina "apri-qui.html" che mostra tutti i ricordi senza internet e senza Firebase.
import { scaricaFoto } from './photos.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ───────── ZIP minimale (senza compressione: le foto JPEG sono già compresse) ───────── */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function dosTime(d) {
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2),
    date: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

class Zip {
  constructor() { this.parts = []; this.central = []; this.offset = 0; this.when = dosTime(new Date()); }

  async add(name, data) {
    const bytes = data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : typeof data === 'string' ? new TextEncoder().encode(data) : data;
    const nameBytes = new TextEncoder().encode(name);
    const crc = crc32(bytes);
    const size = bytes.length;
    const head = new DataView(new ArrayBuffer(30));
    head.setUint32(0, 0x04034b50, true);
    head.setUint16(4, 20, true);
    head.setUint16(6, 0x0800, true); // nomi in UTF-8
    head.setUint16(8, 0, true); // nessuna compressione
    head.setUint16(10, this.when.time, true);
    head.setUint16(12, this.when.date, true);
    head.setUint32(14, crc, true);
    head.setUint32(18, size, true);
    head.setUint32(22, size, true);
    head.setUint16(26, nameBytes.length, true);
    head.setUint16(28, 0, true);
    this.parts.push(head.buffer, nameBytes, data instanceof Blob ? data : bytes);

    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true);
    cd.setUint16(4, 20, true);
    cd.setUint16(6, 20, true);
    cd.setUint16(8, 0x0800, true);
    cd.setUint16(10, 0, true);
    cd.setUint16(12, this.when.time, true);
    cd.setUint16(14, this.when.date, true);
    cd.setUint32(16, crc, true);
    cd.setUint32(20, size, true);
    cd.setUint32(24, size, true);
    cd.setUint16(28, nameBytes.length, true);
    cd.setUint32(42, this.offset, true);
    this.central.push(cd.buffer, nameBytes);
    this.offset += 30 + nameBytes.length + size;
    this.count = (this.count || 0) + 1;
  }

  blob() {
    const cdSize = this.central.reduce((n, p) => n + (p.byteLength ?? p.length), 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, this.count || 0, true);
    end.setUint16(10, this.count || 0, true);
    end.setUint32(12, cdSize, true);
    end.setUint32(16, this.offset, true);
    return new Blob([...this.parts, ...this.central, end.buffer], { type: 'application/zip' });
  }
}

/* ───────── raccolta dei dati ───────── */
const comeData = (t) => (t?.toDate ? t.toDate().toISOString() : typeof t === 'number' && t > 1e12 ? new Date(t).toISOString() : t ?? null);

function pulisci(obj) {
  if (Array.isArray(obj)) return obj.map(pulisci);
  if (obj && typeof obj === 'object') {
    if (obj.toDate) return comeData(obj);
    return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, k === 'creato' ? comeData(v) : pulisci(v)]));
  }
  return obj;
}

// state: lo stato dell'app; onProgress(fatto, totale, messaggio)
export async function creaCopia(state, onProgress) {
  const dati = pulisci({
    app: 'My&Vi',
    esportato: new Date().toISOString(),
    coppia: state.coppia,
    membri: state.membri,
    viaggi: state.viaggi,
    blocchi: state.blocchi,
    rullino: state.rullino,
    storia: state.storia,
    voci: state.voci,
    liste: state.liste,
    // lettere: quelle sigillate per chi fa la copia hanno solo la busta (testo: null)
    lettere: state.lettere || [],
  });

  // tutte le foto, ognuna una volta sola
  const foto = new Map();
  const riferimenti = [];
  const segna = (f) => {
    if (!f?.url) return;
    if (!foto.has(f.url)) foto.set(f.url, `foto/${String(foto.size + 1).padStart(4, '0')}.${/\.(png|webp)$/.exec(f.path || '')?.[1] || 'jpg'}`);
    f.file = foto.get(f.url);
    riferimenti.push(f);
  };
  dati.viaggi.forEach((v) => { segna(v.copertina); segna(v.copertina?.dietro); });
  dati.blocchi.forEach((b) => (b.foto || []).forEach(segna));
  dati.rullino.forEach((r) => segna(r.foto));
  dati.storia.forEach((s) => segna(s.foto));
  Object.values(dati.membri || {}).forEach((m) => { [m?.figura, m?.guida].forEach((f) => { segna(f); segna(f?.pura); }); });
  segna(dati.coppia?.figura);
  segna(dati.coppia?.continua);
  [...(dati.coppia?.facce || []), ...(dati.coppia?.tendina || [])].forEach(segna);

  const zip = new Zip();
  const mancanti = [];
  const elenco = [...foto.entries()];
  let fatte = 0;
  const tot = elenco.length;
  onProgress?.(0, tot, 'Preparo la copia…');

  // tre foto alla volta
  const coda = [...elenco];
  const scaricate = new Map();
  async function lavoratore() {
    while (coda.length) {
      const [url, nome] = coda.shift();
      try {
        scaricate.set(nome, await scaricaFoto(url));
      } catch {
        mancanti.push(url);
      }
      fatte++;
      onProgress?.(fatte, tot, `Foto ${fatte} di ${tot}`);
    }
  }
  await Promise.all([lavoratore(), lavoratore(), lavoratore()]);

  // in ordine, per un archivio ordinato
  for (const [, nome] of elenco) {
    const b = scaricate.get(nome);
    if (b) await zip.add(nome, b);
  }
  // le foto non arrivate non lasciano immagini rotte nella pagina offline
  riferimenti.forEach((f) => { if (!scaricate.has(f.file)) { delete f.file; f.nonScaricata = true; } });
  scaricate.clear();
  if (mancanti.length) dati.fotoNonScaricate = mancanti;

  await zip.add('dati.json', JSON.stringify(dati, null, 2));
  await zip.add('apri-qui.html', paginaOffline(dati));
  await zip.add('LEGGIMI.txt', [
    'Copia di sicurezza di My&Vi',
    `Creata il ${new Date().toLocaleString('it-IT')}`,
    '',
    '• Apri "apri-qui.html" con un browser (Safari, Chrome…) per rivedere tutti i ricordi, anche senza internet.',
    '• La cartella "foto" contiene tutte le foto in alta qualità.',
    '• "dati.json" contiene tutti i testi e le informazioni, in un formato che un programmatore può reimportare.',
    mancanti.length ? `• Attenzione: ${mancanti.length} foto non sono state scaricate (problemi di rete).` : '',
  ].join('\n'));

  const oggi = new Date();
  const giorno = `${oggi.getFullYear()}-${String(oggi.getMonth() + 1).padStart(2, '0')}-${String(oggi.getDate()).padStart(2, '0')}`;
  return { blob: zip.blob(), nome: `MyVi-copia-${giorno}.zip`, foto: tot - mancanti.length, mancanti: mancanti.length };
}

/* ───────── pagina che si apre senza internet ───────── */
function paginaOffline(d) {
  const json = JSON.stringify(d).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>My&amp;Vi · copia del ${esc(new Date(d.esportato).toLocaleDateString('it-IT'))}</title>
<style>
  :root { --bg:#f6eee9; --fg:#2f1d19; --muted:#8a6a62; --card:#fffaf7; --acc:#b4523a; color-scheme: light dark; }
  @media (prefers-color-scheme: dark) { :root { --bg:#1c1412; --fg:#f4e7e1; --muted:#b39a92; --card:#271c19; --acc:#ec9a7f; } }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--fg); font:17px/1.55 -apple-system, system-ui, sans-serif; }
  main { max-width: 760px; margin: 0 auto; padding: 32px 20px 80px; }
  h1, h2, h3, .serif { font-family: ui-serif, "New York", Georgia, serif; font-weight: 400; }
  h1 { font-size: 56px; margin: 0; letter-spacing: -.02em; } h1 em { color: var(--acc); }
  .sub { color: var(--muted); margin: 6px 0 34px; }
  nav a { display:inline-block; margin: 0 8px 8px 0; padding: 7px 14px; border-radius: 99px; background: var(--card); color: var(--fg); text-decoration: none; font-size: 15px; }
  section.sez { margin-top: 54px; } section.sez > h2 { font-size: 36px; margin: 0 0 18px; }
  .trip { background: var(--card); border-radius: 22px; overflow: hidden; margin-bottom: 26px; }
  .trip > img { width: 100%; max-height: 420px; object-fit: cover; display: block; }
  .trip .in { padding: 18px 20px 22px; }
  .trip h3 { font-size: 34px; margin: 0; }
  .k { font-size: 12px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .day { margin-top: 22px; } .day h4 { margin: 0 0 8px; font: 400 23px ui-serif, Georgia, serif; }
  .day .k { color: var(--acc); }
  p { margin: 0 0 12px; white-space: pre-line; }
  .ph { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 6px; margin: 10px 0 14px; }
  .ph img { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 10px; display: block; }
  .ph.one { grid-template-columns: 1fr; } .ph.one img { aspect-ratio: auto; max-height: 520px; }
  figcaption, .note { font-size: 14px; color: var(--muted); }
  blockquote { margin: 16px 0; font: italic 24px/1.3 ui-serif, Georgia, serif; color: var(--acc); }
  .chip { display: inline-block; padding: 8px 12px; border-radius: 12px; background: var(--bg); margin: 6px 0; font-size: 15px; }
  a { color: var(--acc); }
  .tl { list-style: none; padding: 0; margin: 0; } .tl li { background: var(--card); border-radius: 18px; padding: 16px 18px; margin-bottom: 14px; }
  .tl img { width: 100%; border-radius: 12px; margin-top: 10px; display: block; }
  .list { background: var(--card); border-radius: 18px; padding: 14px 18px; margin-bottom: 14px; }
  .list h3 { margin: 0 0 6px; font-size: 24px; } .list li { margin: 4px 0; } .done { opacity: .55; text-decoration: line-through; }
  img { cursor: zoom-in; } .zoom { position: fixed; inset: 0; background: rgba(0,0,0,.92); display: grid; place-items: center; z-index: 9; }
  .zoom img { max-width: 100vw; max-height: 100vh; object-fit: contain; cursor: zoom-out; }
</style></head>
<body><main id="m"></main>
<script id="dati" type="application/json">${json}</script>
<script>
const d = JSON.parse(document.getElementById('dati').textContent);
const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const dt = (s, o) => { if (!s) return ''; const [y,m,g] = String(s).split('-').map(Number); return new Date(y, (m||1)-1, g||1).toLocaleDateString('it-IT', o || { day:'numeric', month:'long', year:'numeric' }); };
const img = (f, c) => f && f.file ? '<img src="' + e(f.file) + '" alt="' + e(c || '') + '" loading="lazy">' : '';
const ord = (a, b) => (a.ordine ?? 0) - (b.ordine ?? 0);
function blocco(b) {
  switch (b.tipo) {
    case 'testo': return (b.testo || '').split(/\\n\\s*\\n/).map((p) => '<p>' + e(p) + '</p>').join('');
    case 'foto': { const f = b.foto || []; return '<figure style="margin:0"><div class="ph' + (f.length === 1 ? ' one' : '') + '">' + f.map((x) => img(x, b.didascalia)).join('') + '</div>' + (b.didascalia ? '<figcaption>' + e(b.didascalia) + '</figcaption>' : '') + '</figure>'; }
    case 'luogo': return '<div class="chip">📍 <b>' + e(b.nome) + '</b>' + (b.nota ? ' — ' + e(b.nota) : '') + (b.lat != null ? ' · <span class="note">' + b.lat + ', ' + b.lng + '</span>' : '') + '</div>';
    case 'frase': return '<blockquote>“' + e(b.testo) + '”' + (b.autore ? '<div class="note">— ' + e(b.autore) + '</div>' : '') + '</blockquote>';
    case 'biglietto': return '<div class="chip">🎟️ <b>' + e(b.titolo) + '</b>' + (b.dettaglio ? ' · ' + e(b.dettaglio) : '') + (b.prezzo ? ' · ' + e(b.prezzo) : '') + '</div>';
    case 'link': return '<div class="chip">🔗 <a href="' + e(b.url) + '">' + e(b.titolo || b.url) + '</a></div>';
    default: return '';
  }
}
const viaggi = [...(d.viaggi || [])].sort((a, b) => (b.dal || '').localeCompare(a.dal || ''));
let h = '<h1>My<em>&amp;</em>Vi</h1><p class="sub">Copia dei vostri ricordi del ' + e(new Date(d.esportato).toLocaleString('it-IT')) + (d.coppia && d.coppia.inizio ? ' · insieme dal ' + e(dt(d.coppia.inizio)) : '') + '</p>';
h += '<nav><a href="#viaggi">Viaggi</a><a href="#storia">La nostra storia</a><a href="#insieme">Insieme</a>' + ((d.lettere || []).length ? '<a href="#lettere">Lettere</a>' : '') + '</nav>';
h += '<section class="sez" id="viaggi"><h2>Viaggi</h2>' + (viaggi.length ? '' : '<p class="note">Nessun viaggio.</p>');
for (const v of viaggi) {
  const bl = (d.blocchi || []).filter((b) => b.viaggio === v.id).sort(ord);
  const giorni = [...(v.giorni || [])].sort((a, b) => (a.data || '9').localeCompare(b.data || '9'));
  const ids = new Set(giorni.map((g) => g.id));
  h += '<article class="trip">' + img(v.copertina, v.citta) + '<div class="in"><div class="k">' + e([v.paese, v.dal ? dt(v.dal) + (v.al && v.al !== v.dal ? ' – ' + dt(v.al) : '') : ''].filter(Boolean).join(' · ')) + '</div><h3>' + e(v.citta) + '</h3>' + (v.sottotitolo ? '<p class="note serif" style="font-size:18px;font-style:italic">' + e(v.sottotitolo) + '</p>' : '') + (v.canzone ? '<div class="chip">🎵 <b>' + e(v.canzone.titolo) + '</b> · ' + e(v.canzone.artista) + (v.canzone.link ? ' · <a href="' + e(v.canzone.link) + '">ascoltala</a>' : '') + '</div>' : '');
  h += bl.filter((b) => !ids.has(b.giorno)).map(blocco).join('');
  giorni.forEach((g, i) => { h += '<div class="day"><div class="k">Giorno ' + (i + 1) + (g.data ? ' · ' + e(dt(g.data, { weekday:'long', day:'numeric', month:'long' })) : '') + '</div>' + (g.titolo ? '<h4>' + e(g.titolo) + '</h4>' : '') + bl.filter((b) => b.giorno === g.id).map(blocco).join('') + '</div>'; });
  const roll = (d.rullino || []).filter((r) => r.viaggio === v.id);
  if (roll.length) h += '<div class="day"><div class="k">Rullino · ' + roll.length + ' foto</div><div class="ph">' + roll.map((r) => img(r.foto)).join('') + '</div></div>';
  h += '</div></article>';
}
h += '</section><section class="sez" id="storia"><h2>La nostra storia</h2><ol class="tl">';
for (const s of [...(d.storia || [])].sort((a, b) => (a.data || '').localeCompare(b.data || ''))) h += '<li><div class="k">' + e(s.soloMese ? dt(s.data, { month:'long', year:'numeric' }) : dt(s.data)) + '</div><h3 style="margin:2px 0 6px;font-size:24px">' + e(s.titolo) + '</h3>' + (s.testo ? '<p>' + e(s.testo) + '</p>' : '') + img(s.foto, s.titolo) + '</li>';
h += '</ol></section><section class="sez" id="insieme"><h2>Insieme</h2>';
const LISTE = (d.liste && d.liste.length) ? Object.fromEntries([...d.liste].sort((a, b) => (a.ordine ?? 0) - (b.ordine ?? 0)).map((l) => [l.id, l.titolo])) : { dove: 'Dove andare', cucinare: 'Cosa cucinare', fare: 'Da fare insieme' };
for (const [id, t] of Object.entries(LISTE)) { const v = (d.voci || []).filter((x) => x.lista === id); h += '<div class="list"><h3>' + t + '</h3><ul>' + (v.map((x) => '<li class="' + (x.fatto ? 'done' : '') + '">' + e(x.testo) + '</li>').join('') || '<li class="note">Vuota</li>') + '</ul></div>'; }
h += '</section>';
const LET = [...(d.lettere || [])].sort((a, b) => (a.apre || '').localeCompare(b.apre || ''));
if (LET.length) {
  h += '<section class="sez" id="lettere"><h2>Lettere</h2>';
  for (const l of LET) {
    const da = d.membri && d.membri[l.autore] ? d.membri[l.autore].nome : '';
    h += '<div class="list"><div class="k">' + e([da ? 'Da ' + da : '', l.apre ? 'si apre il ' + dt(l.apre) : ''].filter(Boolean).join(' · ')) + '</div><h3>' + e(l.busta || 'Una lettera') + '</h3>'
      + (l.testo != null ? String(l.testo).split(/\\n\\s*\\n/).map((p) => '<p>' + e(p) + '</p>').join('') : '<p class="note">Ancora sigillata: in questa copia c’è solo la busta. Rifai la copia dopo il giorno in cui si apre.</p>') + '</div>';
  }
  h += '</section>';
}
document.getElementById('m').innerHTML = h;
document.addEventListener('click', (ev) => {
  const z = document.querySelector('.zoom'); if (z) { z.remove(); return; }
  const i = ev.target.closest('img'); if (!i) return;
  const o = document.createElement('div'); o.className = 'zoom'; o.innerHTML = '<img src="' + i.getAttribute('src') + '">'; document.body.appendChild(o);
});
</script></body></html>`;
}

// Consegna del file: su iPhone apre "Condividi" (→ Salva su File), sul computer lo scarica.
export async function salvaFile(blob, nome) {
  const file = new File([blob], nome, { type: 'application/zip' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: nome }); return 'condiviso'; }
    catch (e) { if (e?.name === 'AbortError') return 'annullato'; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return 'scaricato';
}
