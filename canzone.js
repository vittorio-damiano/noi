// La canzone di un viaggio: si cerca nel catalogo di Apple (gratis, senza account) e se ne ascolta il pezzo di 30 secondi.
const CATALOGO = 'https://itunes.apple.com/';

const daCatalogo = (x) => ({
  id: x.trackId,
  titolo: (x.trackName || '').replace(/\s*(?:[([][^)\]]*remaster[^)\]]*[)\]]|-[^-([]*remaster[^-]*$)/i, ''),
  artista: x.artistName || '',
  mini: x.artworkUrl100 || '',
  copertina: (x.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
  anteprima: x.previewUrl || '',
  link: x.trackViewUrl || '',
});

// Niente "media=music" nell'indirizzo: su iPhone Apple lo dirotta all'app Musica e la ricerca non risponde.
async function chiedi(indirizzo, signal) {
  const r = await fetch(CATALOGO + indirizzo, { signal });
  if (!r.ok) throw new Error(`Catalogo: ${r.status}`);
  return ((await r.json()).results || []).filter((x) => x.kind === 'song').map(daCatalogo);
}
export async function cercaCanzoni(testo, signal) {
  const trovate = await chiedi(`search?${new URLSearchParams({ term: testo, country: 'IT', entity: 'song', limit: 40 })}`, signal);
  const basi = /karaoke|tribute|originally performed|in the style of/i; // basi e imitazioni, a meno che non si cerchino
  const buone = basi.test(testo) ? trovate : trovate.filter((c) => !basi.test(`${c.titolo} ${c.artista}`));
  // la stessa canzone esce in tanti album: ne basta una
  const viste = new Set();
  const chiave = (c) => `${c.titolo.replace(/\s*[([].*$/, '')}|${c.artista}`.toLowerCase();
  return buone.filter((c) => c.anteprima && !viste.has(chiave(c)) && viste.add(chiave(c))).slice(0, 15);
}
export const suSpotify = (c) => `https://open.spotify.com/search/${encodeURIComponent(`${c.titolo} ${c.artista}`)}`;

/* ───────── l'ascolto: una canzone alla volta, ricomincia da capo finché non la si ferma ───────── */
const audio = new Audio();
audio.preload = 'none';
audio.loop = true;
let attuale = null, stato = 'ferma', riprovata = false; // stato: ferma | carica | suona
let avvisa = () => {}, sbaglio = () => {};
export const alCambio = (fn, errore) => { avvisa = fn; sbaglio = errore; };
const passa = (s) => { if (s === stato) return; stato = s; avvisa(); };
export const statoDi = (c) => (c && attuale && c.id === attuale.id ? stato : 'ferma');
export const secondi = () => audio.currentTime || 0;

function parti() {
  // se il pezzo non si carica ci pensa l'evento "error"; qui resta solo il telefono che non lascia partire l'audio
  audio.play().catch((e) => { if (e.name === 'NotAllowedError') passa('ferma'); });
}
// l'indirizzo del pezzo può cambiare col tempo: se non risponde si chiede quello nuovo, una volta sola
async function guasta() {
  if (!attuale || stato === 'ferma') return;
  const c = attuale;
  if (!riprovata) {
    riprovata = true;
    const [nuova] = await chiedi(`lookup?${new URLSearchParams({ id: c.id, country: 'IT', entity: 'song' })}`).catch(() => []);
    if (attuale !== c || stato === 'ferma') return;
    if (nuova?.anteprima) { audio.src = nuova.anteprima; parti(); return; }
  }
  attuale = null; // al prossimo tocco si ricarica da capo
  passa('ferma');
  audio.pause();
  sbaglio();
}
export function suona(c) {
  if (statoDi(c) !== 'ferma') { ferma(); return; }
  if (attuale?.id !== c.id) { audio.src = c.anteprima; riprovata = false; }
  attuale = c;
  passa('carica');
  if ('mediaSession' in navigator && 'MediaMetadata' in window) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: c.titolo, artist: c.artista, artwork: [{ src: c.copertina, sizes: '600x600' }] });
  }
  parti();
}
export function ferma() {
  if (stato === 'ferma') return;
  passa('ferma');
  audio.pause();
}
audio.addEventListener('playing', () => { if (stato !== 'ferma') passa('suona'); });
audio.addEventListener('pause', () => passa('ferma'));
audio.addEventListener('error', guasta);
document.addEventListener('visibilitychange', () => { if (document.hidden) ferma(); }); // chiudendo l'app la musica smette
