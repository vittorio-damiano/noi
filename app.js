import * as store from './store.js';
import { state } from './store.js';
import { apriFoto, caricaFoto, caricaTante, caricaTela, eliminaFoto, scaricaFoto } from './photos.js';
import { fascia, misuraNome, parolaLunga, posto, ritaglia } from './taglio.js';
import { creaCopia, salvaFile } from './backup.js';
import { alCambio, cercaCanzoni, ferma, secondi, statoDi, suona, suSpotify } from './canzone.js';

const APP = 'My&Vi';
const app = document.getElementById('app');
const tabbar = document.getElementById('tabbar');
const sheet = document.getElementById('sheet');
const backdrop = document.getElementById('sheetBackdrop');
const toastEl = document.getElementById('toast');
const lb = document.getElementById('lightbox');
const lbImg = lb.querySelector('img');
const lbCount = lb.querySelector('.lb-count');
const themeMeta = document.querySelector('meta[name="theme-color"]');
const topbar = document.getElementById('topbar');

const canTransition = 'startViewTransition' in document;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const scrollMemo = new Map();
const ui = { edit: false, rollAll: {}, holdUntil: 0 };
let depth = 0;
let giro = ''; // il giro guidato della prima volta: '' | 'carico' | 'via' | 'fatto'

history.scrollRestoration = 'manual';

// Liste di Insieme: le tre di partenza finché non se ne crea o modifica una; da lì in poi stanno nel database
const LISTE_BASE = [
  { id: 'dove', titolo: 'Dove andare', colore: 'rosa', ordine: 0 },
  { id: 'cucinare', titolo: 'Cosa cucinare', colore: 'tiffany', ordine: 1 },
  { id: 'fare', titolo: 'Da fare insieme', colore: 'giallo', ordine: 2 },
];
const COLORI_LISTE = ['rosa', 'tiffany', 'giallo', 'lilla', 'pesca', 'cielo'];
const SUGGERIMENTI_LISTE = ['Film da vedere', 'Giochi da fare', 'Libri da leggere', 'Ristoranti da provare', 'Serie da guardare', 'Regali da farci'];
const COLORI = ['#b4523a', '#c8643b', '#c25a7c', '#8e3b46', '#7a5fb0', '#3d5a9e', '#2f6f8f', '#2a8579', '#8a7a3c', '#5b5b5b'];

/* ───────── utilità ───────── */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ms = (t) => (t?.toMillis ? t.toMillis() : typeof t === 'number' ? t : 0);
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
const parseISO = (s) => {
  if (!s) return null;
  const [y, m, d] = String(s).split('-').map(Number);
  return y ? new Date(y, (m || 1) - 1, d || 1) : null;
};
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fmt = (s, o) => parseISO(s)?.toLocaleDateString('it-IT', o) ?? '';
const LUNGA = { day: 'numeric', month: 'long', year: 'numeric' };
const giorniTra = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 864e5);
const piuGiorni = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };

function periodo(dal, al) {
  const a = parseISO(dal), b = parseISO(al);
  if (!a) return '';
  if (!b || dal === al) return fmt(dal, LUNGA);
  const mese = (d) => d.toLocaleDateString('it-IT', { month: 'long' });
  if (a.getFullYear() === b.getFullYear()) {
    if (a.getMonth() === b.getMonth()) return `${a.getDate()}–${b.getDate()} ${mese(a)} ${a.getFullYear()}`;
    return `${a.getDate()} ${mese(a)} – ${b.getDate()} ${mese(b)} ${a.getFullYear()}`;
  }
  return `${fmt(dal, LUNGA)} – ${fmt(al, LUNGA)}`;
}
const quando = (dal) => cap(fmt(dal, { month: 'long', year: 'numeric' }));
// piccole cose da ricordare solo su questo telefono (in navigazione privata può non funzionare: pazienza)
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch {} return null; };
const giornoLabel = (s) => cap(fmt(s, { weekday: 'long', day: 'numeric', month: 'long' }));
const paragrafi = (t) => String(t || '').trim().split(/\n\s*\n/).map((p) => `<p>${esc(p)}</p>`).join('');
const safeUrl = (u) => { u = String(u || '').trim(); return /^https?:\/\//i.test(u) ? u : u ? `https://${u}` : ''; };

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ico = {
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  check: svg('<path d="M5 12.5l4.2 4L19 7"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  pencil: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
  trash: svg('<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>'),
  up: svg('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  down: svg('<path d="M12 5v14M6 13l6 6 6-6"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'),
  pin: svg('<path d="M12 20.5s-6-5.4-6-10a6 6 0 0 1 12 0c0 4.6-6 10-6 10z"/><circle cx="12" cy="10.5" r="2.2"/>'),
  link: svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>'),
  foto: svg('<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><circle cx="12" cy="12" r="3.2"/>'),
  testo: svg('<path d="M5 6.5h14M5 11h14M5 15.5h9"/>'),
  luogo: svg('<path d="M12 20.5s-6-5.4-6-10a6 6 0 0 1 12 0c0 4.6-6 10-6 10z"/><circle cx="12" cy="10.5" r="2.2"/>'),
  frase: svg('<path d="M6 17c2.5-1 3.5-3 3.5-6H6V7h4v4M14 17c2.5-1 3.5-3 3.5-6H14V7h4v4"/>'),
  biglietto: svg('<path d="M4 7.5h16v3a1.5 1.5 0 0 0 0 3v3H4v-3a1.5 1.5 0 0 0 0-3z"/><path d="M14.5 7.5v9" stroke-dasharray="1.6 1.8"/>'),
  rullino: svg('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
  giornata: svg('<rect x="4" y="5.5" width="16" height="14" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>'),
  viaggio: svg('<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.4 2.4 3.6 5.3 3.6 8.6s-1.2 6.2-3.6 8.6c-2.4-2.4-3.6-5.3-3.6-8.6S9.6 5.8 12 3.4z"/>'),
  storia: svg('<path d="M6 3.5v17M6 6.5h11l-2.2 3.2L17 13H6"/>'),
  insieme: svg('<path d="m4 7 2 2 3.5-3.5M4 15.5l2 2 3.5-3.5M12.5 7.5H20M12.5 16H20"/>'),
  download: svg('<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/>'),
  avanti: svg('<path d="M9 5l7 7-7 7"/>'),
  persona: svg('<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.6 4.1-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/>'),
  nota: svg('<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.7" cy="17.5" r="2.4"/><circle cx="16.7" cy="15.5" r="2.4"/>'),
  suona: svg('<path d="M8.5 5.8v12.4L18.6 12z"/>'),
  pausa: svg('<path d="M8.6 6v12M15.4 6v12"/>'),
  busta: svg('<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4.2 7.2 12 13l7.8-5.8"/>'),
};
const TIPI = {
  foto: { nome: 'Foto', nuovo: 'Nuove foto' },
  testo: { nome: 'Testo', nuovo: 'Due righe' },
  luogo: { nome: 'Luogo', nuovo: 'Un posto' },
  frase: { nome: 'Frase', nuovo: 'Una frase detta' },
  biglietto: { nome: 'Biglietto', nuovo: 'Un biglietto' },
  link: { nome: 'Link', nuovo: 'Un link' },
};

function photo(f, alt = '', { cls = '', vt = '', eager = false, small = false, zoom = false } = {}) {
  const src = typeof f === 'string' ? f : small ? f?.thumb || f?.url : f?.url || f?.thumb;
  const style = vt ? ` style="view-transition-name:${vt};view-transition-class:cover"` : '';
  const z = zoom && f?.url ? ` data-zoom="${esc(f.url)}"` : '';
  return `<div class="ph ${cls}"${style}${z}>${src ? `<img src="${esc(src)}" alt="${esc(alt)}" ${eager ? '' : 'loading="lazy"'} decoding="async" onerror="this.remove()">` : ''}</div>`;
}
// il + in alto: c'è accanto al titolo e, scorrendo, nella barra compatta
const PIU = { viaggi: ['trip-new', 'Nuovo viaggio'], insieme: ['voce-new', 'Aggiungi un’idea o una lista'] };
const piuAlto = (view) => `<button class="piu-btn" data-action="${PIU[view][0]}" aria-label="${PIU[view][1]}">${ico.plus}</button>`;
const plusRow = (label, action, data = '') => `<button class="add-row" data-action="${action}" ${data}>${ico.plus}<span>${label}</span></button>`;
const tools = (items) => `<div class="tools">${items.map(([a, icon, label, data = '']) => `<button type="button" data-action="${a}" ${data} aria-label="${label}">${icon}</button>`).join('')}</div>`;
const empty = (titolo, testo) => `<div class="empty"><p class="empty-title">${esc(titolo)}</p><p>${esc(testo)}</p></div>`;

/* ───────── dati derivati ───────── */
const viaggiOrdinati = () => [...state.viaggi].sort((a, b) => (b.dal || '').localeCompare(a.dal || '') || ms(b.creato) - ms(a.creato));
const blocchiDi = (id) => state.blocchi.filter((b) => b.viaggio === id).sort((a, b) => (a.ordine ?? 0) - (b.ordine ?? 0) || ms(a.creato) - ms(b.creato));
const rullinoDi = (id) => state.rullino.filter((r) => r.viaggio === id).sort((a, b) => ms(a.creato) - ms(b.creato));
const giorniDi = (v) => [...(v.giorni || [])].sort((a, b) => (a.data || '9999').localeCompare(b.data || '9999'));
const vociDi = (l) => state.voci.filter((x) => x.lista === l).sort((a, b) => ms(a.creato) - ms(b.creato));
const trovaViaggio = (id) => state.viaggi.find((v) => v.id === id);
const numeroGiorno = (v, d, i) => (v.dal && d.data ? giorniTra(v.dal, d.data) + 1 : i + 1);
const prossimoOrdine = (id) => Math.max(0, ...blocchiDi(id).map((b) => b.ordine ?? 0)) + 1;
const nomeDi = (u) => state.membri?.[u]?.nome;
const listeAttuali = () => (state.liste?.length
  ? [...state.liste].sort((a, b) => (a.ordine ?? 0) - (b.ordine ?? 0) || ms(a.creato) - ms(b.creato))
  : LISTE_BASE);
// la prima volta che si toccano le liste, quelle di partenza vengono salvate davvero
const semiListe = () => (state.liste?.length ? [] : LISTE_BASE.map((l) => ({
  op: 'set', col: 'liste', id: l.id, data: { titolo: l.titolo, colore: l.colore, ordine: l.ordine, creato: store.stamp(), autore: store.uid() },
})));

/* ───────── percorsi e rendering ───────── */
function parse(hash = location.hash) {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'viaggi' && parts[1]) return { section: 'viaggi', view: 'viaggio', id: decodeURIComponent(parts[1]) };
  if (parts[0] === 'lettere' && parts[1]) return { section: 'lettera', view: 'lettera', id: decodeURIComponent(parts[1]) };
  if (parts[0] === 'lettere') return { section: 'home', view: 'lettere' };
  if (['viaggi', 'storia', 'insieme'].includes(parts[0])) return { section: parts[0], view: parts[0] };
  return { section: 'home', view: 'home' };
}

const views = { home: viewHome, viaggi: viewViaggi, viaggio: viewViaggio, storia: viewStoria, insieme: viewInsieme, lettere: viewLettere, lettera: viewLettera };
// pagine "figlie": hanno la freccia per tornare indietro (e dove tornare se si è arrivati da un link diretto)
const INDIETRO = { viaggio: '#/viaggi', lettere: '#/', lettera: '#/lettere' };

function render() {
  let r = parse();
  let html;
  if (daGuidare()) avviaGiro();
  if (!state.authChecked || (state.user && !state.ready) || giro === 'carico') { r = { section: 'home', view: 'splash' }; html = viewSplash(); }
  else if (!state.user) { r = { section: 'home', view: 'login' }; html = viewLogin(); }
  else if (state.denied) { r = { section: 'home', view: 'login' }; html = viewDenied(); }
  else html = views[r.view](r);

  document.body.dataset.section = r.section;
  document.body.dataset.view = r.view;
  app.innerHTML = html;
  tabbar.querySelectorAll('a').forEach((a) => {
    if (a.dataset.tab === r.section) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  const trip = app.querySelector('.trip');
  document.body.style.setProperty('--sheet-accent', trip ? trip.style.getPropertyValue('--accent') : '');
  const bg = getComputedStyle(document.body).getPropertyValue('--bg').trim();
  themeMeta.content = bg;
  document.documentElement.style.backgroundColor = bg; // anche lo spazio quando si tira la pagina oltre il bordo
  document.title = r.view === 'viaggio' ? `${trovaViaggio(r.id)?.citta ?? 'Viaggio'} · ${APP}` : r.view === 'lettera' ? `Lettera · ${APP}` : APP;
  if (r.view === 'login') bindLogin();
  aggiornaTopbar(r);
  if (r.view === 'home') preparaTendina(); else togliTendina();
  avviaNome();
  accordaCanzone(r);
  avviaContinua(r.view);
  ricordaScatti();
}

// Gli scatti dell'apertura si tengono anche sul telefono: servono subito, prima di collegarsi (script in cima a index.html)
// Stanno nel database (collezione "scatti"), non tra le foto: da lì il telefono può copiarseli.
let scattiVisti = null, scattiPronti = Promise.resolve();
function ricordaScatti() {
  if (!state.ready || !state.user) return scattiPronti;
  const ids = state.coppia?.scatti || [], chiave = ids.join('|');
  if (chiave === scattiVisti) return scattiPronti;
  scattiVisti = chiave;
  return scattiPronti = salvaScatti(ids, chiave);
}
async function salvaScatti(ids, chiave) {
  try {
    if ((JSON.parse(localStorage.getItem('scatti') || 'null')?.chiave || '') === chiave) return;
    if (!chiave) { localStorage.removeItem('scatti'); return; }
    const foto = (await Promise.all(ids.map((id) => store.get('scatti', id)))).map((d) => d.foto);
    localStorage.setItem('scatti', JSON.stringify({ chiave, foto }));
  } catch (ex) {
    console.warn('Scatti dell\'apertura:', ex); // ci si riprova alla prossima apertura
  }
}

const TITOLI = { home: APP, viaggi: 'Viaggi', storia: 'La nostra storia', insieme: 'Insieme', lettere: 'Lettere', lettera: 'Lettera' };
function aggiornaTopbar(r = parse()) {
  const titolo = r.view === 'viaggio' ? trovaViaggio(r.id)?.citta || ''
    : r.view === 'lettera' ? state.lettere.find((l) => l.id === r.id)?.busta || 'Lettera'
    : TITOLI[r.view] || '';
  topbar.querySelector('.tb-title').textContent = titolo;
  const back = topbar.querySelector('.tb-back');
  back.hidden = !INDIETRO[r.view];
  if (INDIETRO[r.view]) back.setAttribute('href', INDIETRO[r.view]);
  const piu = topbar.querySelector('.tb-piu');
  piu.hidden = !PIU[r.view];
  if (PIU[r.view]) { piu.dataset.action = PIU[r.view][0]; piu.setAttribute('aria-label', PIU[r.view][1]); }
  const hero = app.querySelector('.hero');
  topbar.dataset.soglia = hero ? Math.max(60, hero.offsetHeight - 70) : 70;
  mostraTopbar();
}
function mostraTopbar() {
  topbar.classList.toggle('show', scrollY > Number(topbar.dataset.soglia || 70) && !['login', 'splash'].includes(document.body.dataset.view));
}
addEventListener('scroll', mostraTopbar, { passive: true });

// Quando arrivano modifiche (anche dall'altro telefono) si ridisegna la pagina, senza perdere la posizione
let queued = false, deferred = false;
function scheduleRender() {
  if (queued) return;
  queued = true;
  setTimeout(() => {
    queued = false;
    const wait = ui.holdUntil - Date.now();
    if (wait > 0) { setTimeout(scheduleRender, wait); return; }
    const a = document.activeElement;
    // non ridisegnare mentre si scrive in un campo della pagina (ma la schermata di accesso deve poter cambiare)
    if (a && app.contains(a) && a.matches('input, textarea') && document.body.dataset.view !== 'login') { deferred = true; return; }
    const y = scrollY;
    render();
    scrollTo(0, y);
  });
}
app.addEventListener('focusout', () => { if (deferred) { deferred = false; setTimeout(scheduleRender, 0); } });

// Cambio di pagina con la barra in basso sempre presente: si muove solo il contenuto.
// Le barre di vetro non entrano nell'animazione: durante una view transition iPhone disegna la loro sfocatura come
// un rettangolo pieno (una banda in alto e gli angoli colorati dietro la barra in basso). Anche lo sfondo cambia
// subito, senza sfumare: nella zona dell'orologio iPhone mette il colore nuovo all'istante e si vedrebbe lo stacco.
const SENZA_BARRA = ['viaggio', 'lettera', 'login', 'splash'];
function cambioPagina(update) {
  update();
  app.classList.remove('entra');
  void app.offsetWidth; // fa ripartire l'animazione anche toccando in fretta più sezioni
  app.classList.add('entra');
}
app.addEventListener('animationend', (e) => { if (e.target === app) app.classList.remove('entra'); });

let vtInCorso = null; // l'animazione del browser in corso (viaggi e lettere)
function transition(dir, aggiorna) {
  // la barra del titolo va decisa subito, non all'evento di scorrimento: arriverebbe ad animazione già partita
  const update = () => { aggiorna(); mostraTopbar(); };
  vtInCorso?.skipTransition();
  if (reduceMotion) { update(); return; }
  if (!SENZA_BARRA.includes(document.body.dataset.view) && !SENZA_BARRA.includes(parse().view)) { cambioPagina(update); return; }
  app.classList.remove('entra');
  if (!canTransition) { update(); return; }
  document.documentElement.dataset.dir = dir;
  const t = vtInCorso = document.startViewTransition(update);
  // se si tocca di nuovo prima della fine, la transizione precedente viene saltata: va bene così
  t.ready.catch(() => {});
  t.updateCallbackDone.catch(() => {});
  t.finished.catch(() => {}).finally(() => {
    if (vtInCorso !== t) return; // ne è già partita un'altra
    vtInCorso = null;
    delete document.documentElement.dataset.dir;
  });
}

function go(hash, dir = 'forward') {
  const current = location.hash || '#/';
  if (hash === current) { scrollTo({ top: 0, behavior: 'smooth' }); return; }
  scrollMemo.set(current, scrollLock ?? scrollY);
  sbloccaPagina(false);
  history.pushState(null, '', hash);
  depth++;
  ui.edit = false;
  transition(dir, () => { render(); scrollTo(0, 0); });
}

function replace(hash) {
  sbloccaPagina(false);
  history.replaceState(null, '', hash);
  ui.edit = false;
  transition('back', () => { render(); scrollTo(0, scrollMemo.get(hash) || 0); });
}

function goBack(fallback) {
  if (depth > 0) history.back();
  else go(fallback, 'back');
}

addEventListener('popstate', () => {
  depth = Math.max(0, depth - 1);
  ui.edit = false;
  closeLightbox();
  sbloccaPagina(false);
  closeSheet();
  const target = location.hash || '#/';
  transition('back', () => { render(); scrollTo(0, scrollMemo.get(target) || 0); });
});

/* ───────── accesso ───────── */
const brand = `My<em>&amp;</em>Vi`;

const fotoNoi = '<img class="foto-noi" src="icons/icon-512.png?v=9" alt="" width="128" height="128">';
function viewSplash() {
  return `<section class="splash"><div class="splash-inner">${fotoNoi}<h1 class="brand">${brand}</h1></div></section>`;
}

function viewLogin() {
  return `
    <section class="login">
      <div class="login-inner">
        ${fotoNoi}
        <h1 class="brand">${brand}</h1>
        <p class="login-sub">Il nostro posto, solo per noi due.</p>
        <form class="form" id="loginForm" novalidate>
          <label class="field"><span>Email</span><input name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="off" required></label>
          <label class="field"><span>Password</span><input name="password" type="password" autocomplete="current-password" required></label>
          <p class="form-error" id="loginError" role="alert"></p>
          <button class="btn-primary" type="submit">Entra</button>
          <button class="btn-link" type="button" id="resetBtn">Password dimenticata o da cambiare?</button>
        </form>
      </div>
    </section>`;
}

function viewDenied() {
  return `
    <section class="login">
      <div class="login-inner">
        <h1 class="brand">${brand}</h1>
        <p class="login-sub">Questo account non fa parte di ${esc(APP)}.</p>
        <button class="btn-primary" data-action="logout">Esci</button>
      </div>
    </section>`;
}

const erroreAccesso = (e) => ({
  'auth/invalid-credential': 'Email o password non corrette.',
  'auth/wrong-password': 'Email o password non corrette.',
  'auth/user-not-found': 'Email o password non corrette.',
  'auth/invalid-email': "L'email non sembra giusta.",
  'auth/too-many-requests': 'Troppi tentativi: riprova tra qualche minuto.',
  'auth/network-request-failed': 'Sembra che non ci sia connessione.',
  'auth/missing-password': 'Scrivi la password.',
}[e?.code] || 'Non è stato possibile entrare. Riprova.');

function bindLogin() {
  const form = document.getElementById('loginForm');
  if (!form) return;
  const err = document.getElementById('loginError');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(form));
    const btn = form.querySelector('[type=submit]');
    document.activeElement?.blur?.(); // chiude la tastiera e lascia aggiornare la pagina appena si entra
    btn.disabled = true; btn.textContent = 'Un attimo…'; err.textContent = '';
    try { await store.signIn(email.trim(), password); }
    catch (ex) { err.textContent = erroreAccesso(ex); btn.disabled = false; btn.textContent = 'Entra'; }
  });
  document.getElementById('resetBtn').addEventListener('click', async () => {
    const email = form.email.value.trim();
    if (!email) { err.textContent = 'Scrivi prima la tua email qui sopra.'; form.email.focus(); return; }
    try {
      await store.resetPassword(email);
      err.textContent = '';
      toast('Controlla la posta: c’è il link per scegliere la password');
    } catch (ex) { err.textContent = erroreAccesso(ex); }
  });
}

/* ───────── Home ───────── */
// Un viaggio può essere ancora da fare, in corso o già fatto
const oggiISO = () => iso(new Date());
const fraGiorni = (s) => giorniTra(oggiISO(), s);
const futuro = (v) => !!v.dal && v.dal > oggiISO();
const inCorso = (v) => !!v.dal && v.dal <= oggiISO() && (v.al || v.dal) >= oggiISO();
const viaggiFuturi = () => state.viaggi.filter(futuro).sort((a, b) => a.dal.localeCompare(b.dal));
const viaggiFatti = () => viaggiOrdinati().filter((v) => !futuro(v));

function etichettaViaggio(v) {
  if (futuro(v)) {
    const n = fraGiorni(v.dal);
    return `<span class="cc-badge futuro">${n === 1 ? 'Domani si parte' : `Tra ${n} giorni`}</span>`;
  }
  if (inCorso(v)) return '<span class="cc-badge in-corso">In corso</span>';
  const nGiorni = v.dal && v.al ? giorniTra(v.dal, v.al) + 1 : 0;
  const nFoto = state.blocchi.filter((b) => b.viaggio === v.id).reduce((n, b) => n + (b.foto?.length || 0), 0)
    + state.rullino.filter((r) => r.viaggio === v.id).length;
  const parti = [nGiorni && `${nGiorni} ${nGiorni === 1 ? 'giorno' : 'giorni'}`, nFoto && `${nFoto} foto`].filter(Boolean);
  return parti.length ? `<span class="cc-badge">${parti.join(' · ')}</span>` : '';
}

function coverCard(v, { eager = false } = {}) {
  const kicker = [v.paese, quando(v.dal)].filter(Boolean).join(' · ');
  return `
    <a class="cover-card" href="#/viaggi/${esc(v.id)}" style="--accent:${esc(v.accento || '#b4523a')}">
      ${photo(v.copertina, v.citta, { vt: `cover-${v.id}`, eager })}
      ${etichettaViaggio(v)}
      <div class="cover-text">
        ${kicker ? `<p class="kicker">${esc(kicker)}</p>` : ''}
        <h2 class="cover-title" style="--em:${parolaLunga(v.citta).toFixed(2)};view-transition-name:title-${esc(v.id)}">${esc(v.citta)}</h2>
      </div>
    </a>`;
}

// Tutte le foto con il loro luogo e la loro data
function fotoRicordi() {
  const pool = [];
  state.viaggi.forEach((v) => v.copertina && pool.push({ foto: v.copertina, data: periodo(v.dal, v.al), testo: v.citta, href: `#/viaggi/${v.id}` }));
  state.blocchi.forEach((b) => {
    const v = trovaViaggio(b.viaggio);
    (b.foto || []).forEach((f) => v && pool.push({ foto: f, data: [v.citta, quando(v.dal)].filter(Boolean).join(' · '), testo: b.didascalia || v.citta, href: `#/viaggi/${v.id}` }));
  });
  state.storia.forEach((s) => s.foto && pool.push({ foto: s.foto, data: fmt(s.data, LUNGA), testo: s.titolo, href: '#/storia' }));
  return pool;
}

// Un ricordo per la Home: un anniversario se c'è, altrimenti una foto scelta a caso (la stessa per tutto il giorno)
function ricordoDelGiorno() {
  const oggi = new Date();
  const oggi0 = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate());
  const vicino = (s) => {
    const d = parseISO(s);
    if (!d || d.getFullYear() >= oggi.getFullYear()) return 0;
    const stessa = new Date(oggi.getFullYear(), d.getMonth(), d.getDate());
    return Math.abs((stessa - oggi0) / 864e5) <= 2 ? oggi.getFullYear() - d.getFullYear() : 0;
  };
  const anni = (n) => (n === 1 ? 'Un anno fa, in questi giorni' : `${n} anni fa, in questi giorni`);
  for (const v of viaggiOrdinati()) {
    const n = vicino(v.dal);
    if (n && v.copertina) return { etichetta: anni(n), foto: v.copertina, data: periodo(v.dal, v.al), testo: v.sottotitolo || `Partivamo per ${v.citta}.`, href: `#/viaggi/${v.id}` };
  }
  for (const s of state.storia) {
    const n = !s.soloMese && vicino(s.data);
    if (n) return { etichetta: anni(n), foto: s.foto, data: fmt(s.data, LUNGA), testo: s.titolo, href: '#/storia' };
  }
  const pool = fotoRicordi();
  if (!pool.length) return null;
  const seme = [...iso(oggi)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return { etichetta: 'Il ricordo di oggi', ...pool[seme % pool.length] };
}

const fotoLarga = (f) => f.h / f.w < 0.75; // due persone fianco a fianco
function viewHome() {
  const oggi = new Date();
  const nome = nomeDi(store.uid());
  const inizio = state.coppia?.inizio;
  const ultimo = viaggiFatti()[0];
  const prossimo = viaggiFuturi()[0];
  const ric = ricordoDelGiorno();
  const giorni = inizio ? giorniTra(inizio, iso(oggi)) : 0;
  const data = (month) => cap(oggi.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month }));
  const lunga = state.coppia?.figura?.url && (state.coppia.figura.intera || !fotoLarga(state.coppia.figura)) && data('long').length > 19; // accanto a una foto alta non ci sta: "Mercoledì 30 set"
  return `
    <section class="page home">
      ${fotoTendina().length ? `<button class="linguetta${ls('tendina-usata') ? '' : ' invito'}" data-action="tendina" aria-label="Abbassa la tendina: una vostra foto a sorpresa"><i></i></button>` : ''}
      <header class="head-row">
        <div>
          <p class="kicker">${esc(data(lunga ? 'short' : 'long'))}</p>
          <h1 class="display brand">${brand}</h1>
        </div>
        <button class="avatar-btn" data-action="settings" aria-label="Il tuo profilo e le impostazioni">${nome ? esc(nome.trim().charAt(0).toUpperCase()) : ico.persona}</button>
      </header>
      <p class="hello">${nome ? `Ciao ${esc(nome)}` : ''}</p>

      ${heroHome()}

      ${sezioneLettere()}

      ${ric ? `
        <h2 class="section-label">${esc(ric.etichetta)}</h2>
        <a class="memory card" href="${ric.href}">
          ${photo(ric.foto, ric.testo)}
          <div class="memory-body">
            <p class="memory-date">${esc(ric.data)}</p>
            <p class="memory-text">${esc(ric.testo)}</p>
          </div>
        </a>` : ''}

      ${prossimo ? `<h2 class="section-label">Prossimo viaggio</h2>${coverCard(prossimo)}` : ''}

      ${prossimaAvventura()}

      ${ultimo ? `<h2 class="section-label">Ultimo viaggio</h2>${coverCard(ultimo)}` : ''}

      ${plusRow('Aggiungi un ricordo', 'quick-add')}
      ${promemoriaCopia()}
    </section>`;
}

// Quanto tempo insieme, in anni, mesi e giorni
function durata(a, b) {
  let y = b.getFullYear() - a.getFullYear();
  let m = b.getMonth() - a.getMonth();
  let d = b.getDate() - a.getDate();
  if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
  if (m < 0) { y--; m += 12; }
  return { y: Math.max(0, y), m: Math.max(0, m), d: Math.max(0, d) };
}

// La scheda grande della Home: voi due, i giorni insieme e il prossimo anniversario
function heroHome() {
  const c = state.coppia || {};
  const oggi = new Date();
  const o0 = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate());
  const a = parseISO(c.inizio);
  const due = c.figura?.url ? c.figura : null; // voi due ritagliati: stanno sullo sfondo e sbucano da dietro la scheda
  const dietro = due ? `<div class="dietro${due.intera ? ' intera' : fotoLarga(due) ? ' larga' : ''}" style="--alta:${due.w && due.h ? (due.h / due.w).toFixed(3) : 1};--testa:${Number(due.testa) || 0.5}" aria-hidden="true"><img src="${esc(due.url)}" alt=""></div>` : '';
  if (!a) {
    return `
      ${dietro}
      <button class="hero-home vuoto" data-action="settings">
        <span class="hh-text">
          <span class="hh-kicker">Il vostro inizio</span>
          <span class="hh-big">Da quando state insieme?</span>
          <span class="hh-sub">Tocca per scegliere la data</span>
        </span>
      </button>`;
  }
  const giorni = Math.max(0, Math.round((o0 - a) / 864e5));
  const { y, m, d } = durata(a, o0);
  const parti = [y && `${y}\u00a0${y === 1 ? 'anno' : 'anni'}`, m && `${m}\u00a0${m === 1 ? 'mese' : 'mesi'}`, d && `${d}\u00a0${d === 1 ? 'giorno' : 'giorni'}`].filter(Boolean); // numero e parola non si separano mai
  const prossimo = new Date(o0.getFullYear(), a.getMonth(), a.getDate());
  if (prossimo < o0) prossimo.setFullYear(o0.getFullYear() + 1);
  const mancano = Math.round((prossimo - o0) / 864e5);
  const anni = prossimo.getFullYear() - a.getFullYear();
  const nota = mancano === 0
    ? `Oggi è il vostro anniversario · ${anni} ${anni === 1 ? 'anno' : 'anni'} insieme`
    : mancano === 1 ? 'Domani è il vostro anniversario' : `${mancano} giorni al vostro ${anni}° anniversario`;
  return `
    ${dietro}
    <button class="hero-home${mancano === 0 ? ' festa' : ''}" data-action="settings" aria-label="Giorni insieme: ${giorni}. Tocca per cambiare la data">
      <span class="hh-text">
        <span class="hh-kicker">Insieme da</span>
        <span class="hh-big">${giorni.toLocaleString('it-IT')} <small>${giorni === 1 ? 'giorno' : 'giorni'}</small></span>
        ${parti.length ? `<span class="hh-sub">${esc(parti.join(', '))}</span>` : ''}
        <span class="hh-pill">${esc(nota)}</span>
      </span>
    </button>`;
}

// Una cosa ancora da fare, presa dalle liste di Insieme (la stessa per tutto il giorno)
function prossimaAvventura() {
  const liste = listeAttuali();
  const ids = new Set(liste.map((l) => l.id));
  const aperte = state.voci.filter((v) => !v.fatto && ids.has(v.lista));
  if (!aperte.length) return '';
  const seme = [...iso(new Date())].reduce((h, ch) => (h * 33 + ch.charCodeAt(0)) >>> 0, 11);
  const v = aperte[seme % aperte.length];
  const l = liste.find((x) => x.id === v.lista);
  return `
    <h2 class="section-label">Prossima avventura</h2>
    <a class="next-card tint-${esc(COLORI_LISTE.includes(l?.colore) ? l.colore : 'rosa')}" href="#/insieme">
      <span class="nc-body"><span class="nc-list">${esc(l?.titolo || 'Insieme')}</span><span class="nc-text">${esc(v.testo)}</span></span>
      <span class="nc-go">${ico.avanti}</span>
    </a>`;
}

// Se ci sono ricordi e l'ultima copia è vecchia (o non c'è), un invito discreto a farne una
function promemoriaCopia() {
  const ultima = state.membri?.[store.uid()]?.ultimaCopia;
  const quanti = state.blocchi.length + state.storia.length + state.rullino.length;
  if (state.mode !== 'firebase' || quanti < 5) return '';
  if (ultima && giorniTra(ultima, iso(new Date())) <= 60) return '';
  return `
    <button class="backup-nudge" data-action="backup">
      ${ico.download}
      <span><b>Fai una copia di sicurezza</b><small>${ultima ? `L’ultima è del ${esc(fmt(ultima, LUNGA))}` : 'Testi e foto salvati sul telefono, per sempre'}</small></span>
    </button>`;
}

/* ───────── Viaggi ───────── */
function viewViaggi() {
  const list = viaggiOrdinati();
  const tot = list.reduce((n, v) => n + (v.dal && v.al ? giorniTra(v.dal, v.al) + 1 : 0), 0);
  return `
    <section class="page">
      <header class="head-row">
        <div>
          <p class="kicker">La nostra rivista</p>
          <h1 class="display">Viaggi</h1>
          ${list.length ? `<p class="page-sub">${list.length} ${list.length === 1 ? 'viaggio' : 'viaggi'}${tot ? ` · ${tot} giorni in giro insieme` : ''}</p>` : ''}
        </div>
        ${piuAlto('viaggi')}
      </header>
      ${list.length
        ? `<div class="trip-list">${list.map((v, i) => coverCard(v, { eager: i < 2 })).join('')}</div>`
        : empty('Il primo viaggio vi aspetta', 'Create la pagina di un viaggio, poi aggiungete solo quello che vi va: foto, due righe, i posti.')}
      ${plusRow('Nuovo viaggio', 'trip-new', 'style="margin-top:18px"')}
    </section>`;
}

function blockContent(b) {
  switch (b.tipo) {
    case 'testo':
      return `<div class="b-text">${paragrafi(b.testo)}</div>`;
    case 'foto': {
      const f = (b.foto || []).filter((x) => x?.url || x?.thumb);
      if (!f.length) return '';
      const caption = b.didascalia ? `<figcaption>${esc(b.didascalia)}</figcaption>` : '';
      if (f.length === 1) {
        const tall = b.verticale || (f[0].w && f[0].h > f[0].w * 1.1);
        return `<figure class="b-photo${tall ? ' tall' : ''}">${photo(f[0], b.didascalia, { zoom: true })}${caption}</figure>`;
      }
      const n = Math.min(f.length, 4);
      return `<figure class="b-gallery n${n}"><div class="grid">${f.map((x, i) => photo(x, '', { small: !(n === 3 && i === 0), zoom: true })).join('')}</div>${caption}</figure>`;
    }
    case 'luogo': {
      const q = encodeURIComponent(b.nome || '');
      const coords = b.lat != null && b.lat !== '' && b.lng != null && b.lng !== '';
      const url = coords ? `https://maps.apple.com/?q=${q}&ll=${b.lat},${b.lng}` : `https://maps.apple.com/?q=${q}`;
      return `<a class="b-place" href="${esc(url)}" target="_blank" rel="noopener"><span class="icon-tile">${ico.pin}</span><span><h3>${esc(b.nome)}</h3>${b.nota ? `<p>${esc(b.nota)}</p>` : ''}<p class="open">Apri in Mappe</p></span></a>`;
    }
    case 'frase':
      return `<figure class="b-quote"><blockquote>${esc(b.testo)}</blockquote>${b.autore ? `<cite>— ${esc(b.autore)}</cite>` : ''}</figure>`;
    case 'biglietto':
      return `<div class="b-ticket"><div class="t-main"><small>Biglietto</small><b>${esc(b.titolo)}</b>${b.dettaglio ? `<span>${esc(b.dettaglio)}</span>` : ''}</div>${b.prezzo ? `<div class="t-side">${esc(b.prezzo)}</div>` : ''}</div>`;
    case 'link': {
      const url = safeUrl(b.url);
      let host = url;
      try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { /* resta l'indirizzo */ }
      return `<a class="b-link" href="${esc(url)}" target="_blank" rel="noopener"><span class="icon-tile">${ico.link}</span><span><h3>${esc(b.titolo || host)}</h3><p>${esc(host)}</p></span></a>`;
    }
    default:
      return '';
  }
}

function blockHTML(b, edit) {
  const inner = blockContent(b);
  if (!edit) return inner;
  const d = `data-id="${esc(b.id)}"`;
  return `<div class="blk">${inner}${tools([
    ['blk-move', ico.up, 'Sposta su', `${d} data-dir="-1"`],
    ['blk-move', ico.down, 'Sposta giù', `${d} data-dir="1"`],
    ['blk-edit', ico.pencil, 'Modifica', d],
    ['blk-del', ico.trash, 'Elimina', d],
  ])}</div>`;
}

function dayHTML(v, d, i, blocks, edit) {
  const n = numeroGiorno(v, d, i);
  const titolo = d.titolo || (d.data ? giornoLabel(d.data) : `Giorno ${n}`);
  const dd = `data-trip="${esc(v.id)}" data-id="${esc(d.id)}"`;
  return `
    <section class="day" id="day-${esc(d.id)}">
      <header class="day-head">
        <span class="day-num">Giorno ${n}</span>
        <h2>${esc(titolo)}</h2>
        ${d.data && d.titolo ? `<time>${esc(giornoLabel(d.data))}</time>` : ''}
        ${edit ? tools([['day-edit', ico.pencil, 'Modifica giornata', dd], ['day-del', ico.trash, 'Elimina giornata', dd]]) : ''}
      </header>
      ${blocks.map((b) => blockHTML(b, edit)).join('')}
      ${edit ? `<button class="add-inline" data-action="add-block" data-id="${esc(v.id)}" data-day="${esc(d.id)}">${ico.plus} Aggiungi qui</button>` : ''}
    </section>`;
}

function rollHTML(v, roll, edit) {
  if (!roll.length && !edit) return '';
  const max = 12;
  const all = ui.rollAll[v.id] || roll.length <= max;
  const shown = all ? roll : roll.slice(0, max);
  return `
    <section class="roll">
      <header><h2>Rullino</h2><span>${roll.length} foto</span></header>
      ${roll.length ? `<div class="roll-grid">${shown.map((r, i) => {
        const more = !all && i === shown.length - 1;
        return `<div class="roll-tile">${photo(r.foto, '', { small: true, zoom: !more })}${more ? `<button class="more" data-action="roll-all" data-id="${esc(v.id)}">+${roll.length - max + 1}</button>` : ''}${edit ? `<button class="tile-del" data-action="roll-del" data-id="${esc(r.id)}" aria-label="Elimina foto">${ico.x}</button>` : ''}</div>`;
      }).join('')}</div>` : ''}
      <button class="add-inline" data-action="roll-add" data-id="${esc(v.id)}">${ico.plus} Aggiungi al rullino</button>
    </section>`;
}

// il nome dietro le persone: posizione e grandezza seguono la foto, su qualsiasi schermo
const righeNome = (nome) => misuraNome(nome).righe.map((r) => `<span>${esc(r)}</span>`).join(' ');
// se la foto scende per far posto al nome, sopra continua la sua cima, capovolta e sfocata
const cielo = (src) => `<div class="cielo" aria-hidden="true"><img src="${esc(src)}" alt=""><img src="${esc(src)}" alt=""></div>`;
const conCielo = (ph, p, src) => (p?.giu > 0 ? ph.replace('<img', `${cielo(src)}<img`) : ph);
function stileDietro(p, nome) {
  const m = misuraNome(nome);
  return `--rap:${Number(p.rap)};--y:${Number(p.y)};--giu:${Number(p.giu) || 0};--corpo:${(m.corpo * p.rid).toFixed(4)};--su:${m.su.toFixed(3)}`;
}
// Il nome sale da dietro di voi quando si apre il viaggio, appena le due immagini sono pronte.
// Se la pagina si ridisegna (una modifica, una foto aggiunta) resta fermo al suo posto.
let nomeSalito = '';
function avviaNome() {
  const h = app.querySelector('.hero.profonda');
  if (!h) { nomeSalito = ''; return; }
  if (nomeSalito === h.dataset.viaggio) { h.classList.add('pronta', 'ferma'); return; }
  const inizio = performance.now();
  Promise.allSettled([...h.querySelectorAll('.ph img, .hero-persone')].map((i) => i.decode())).then(() => {
    if (!h.isConnected) return;
    h.style.setProperty('--fra', `${Math.max(0, Math.round(560 - (performance.now() - inizio)))}ms`); // prima finisce di allargarsi la foto
    h.classList.add('pronta');
    nomeSalito = h.dataset.viaggio;
  });
}

function viewViaggio({ id }) {
  const v = trovaViaggio(id);
  if (!v) return `<section class="page"><h1 class="display">Viaggio non trovato</h1><p><a href="#/viaggi">Torna ai viaggi</a></p></section>`;
  const blocks = blocchiDi(id);
  const days = giorniDi(v);
  const roll = rullinoDi(id);
  const dayIds = new Set(days.map((d) => d.id));
  const intro = blocks.filter((b) => !dayIds.has(b.giorno));
  const nFoto = blocks.reduce((n, b) => n + (b.foto?.length || 0), 0) + roll.length;
  const nLuoghi = blocks.filter((b) => b.tipo === 'luogo').length;
  const nGiorni = v.dal && v.al ? giorniTra(v.dal, v.al) + 1 : days.length;
  const stats = [[nGiorni, 'giorno', 'giorni'], [nFoto, 'foto', 'foto'], [nLuoghi, 'luogo', 'luoghi']].filter(([x]) => x > 0);
  const e = ui.edit;
  const kicker = [v.paese, periodo(v.dal, v.al)].filter(Boolean).join(' · ');
  const p = v.copertina?.dietro; // le persone della copertina ritagliate: il nome passa dietro di loro

  return `
    <article class="trip${e ? ' editing' : ''}" style="--accent:${esc(v.accento || '#b4523a')}">
      <header class="hero${v.copertina ? '' : ' no-cover'}${p ? ' profonda' : ''}"${p ? ` data-viaggio="${esc(v.id)}" style="${stileDietro(p, v.citta)}"` : ''}>
        ${conCielo(photo(v.copertina, v.citta, { vt: `cover-${v.id}`, eager: true }), p, v.copertina?.url)}
        ${p ? `<h1 class="hero-dietro">${righeNome(v.citta)}</h1><img class="hero-persone" src="${esc(p.url)}" alt="" decoding="async">` : ''}
        <a href="#/viaggi" class="back-btn glass" data-back aria-label="Torna indietro">${ico.back}</a>
        <button class="edit-btn glass" data-action="toggle-edit">${e ? 'Fine' : 'Modifica'}</button>
        <div class="hero-text">
          ${kicker ? `<p class="kicker">${esc(kicker)}</p>` : ''}
          <h1 class="hero-title" style="--em:${parolaLunga(v.citta).toFixed(2)};view-transition-name:title-${esc(v.id)}">${esc(v.citta)}</h1>
          ${v.sottotitolo ? `<p class="hero-sub">${esc(v.sottotitolo)}</p>` : ''}
        </div>
      </header>
      <div class="trip-body">
        ${e ? `<div class="edit-bar">
          <button class="chip-btn" data-action="trip-edit" data-id="${esc(v.id)}">${ico.pencil} Dettagli e copertina</button>
          <button class="chip-btn" data-action="day-new" data-id="${esc(v.id)}">${ico.giornata} Nuova giornata</button>
          <button class="chip-btn" data-action="canzone" data-id="${esc(v.id)}">${ico.nota} ${v.canzone ? 'Cambia canzone' : 'La nostra canzone'}</button>
        </div>` : ''}
        ${canzoneHTML(v)}
        ${stats.length ? `<ul class="stats">${stats.map(([x, s, p]) => `<li><b>${x}</b>${x === 1 ? s : p}</li>`).join('')}</ul>` : ''}
        ${days.length >= 2 && !e ? `<nav class="day-nav" aria-label="Vai a una giornata">${days.map((d, i) => `
          <button type="button" class="day-chip" data-action="vai-giorno" data-id="day-${esc(d.id)}">
            <b>Giorno ${numeroGiorno(v, d, i)}</b>${d.titolo ? `<span>${esc(d.titolo)}</span>` : d.data ? `<span>${esc(cap(fmt(d.data, { weekday: 'short', day: 'numeric' })))}</span>` : ''}
          </button>`).join('')}</nav>` : ''}
        ${intro.length || (e && !days.length) ? `<section class="day intro">${intro.map((b) => blockHTML(b, e)).join('')}${e ? `<button class="add-inline" data-action="add-block" data-id="${esc(v.id)}" data-day="">${ico.plus} Aggiungi qui</button>` : ''}</section>` : ''}
        ${days.map((d, i) => dayHTML(v, d, i, blocks.filter((b) => b.giorno === d.id), e)).join('')}
        ${!blocks.length && !roll.length ? empty('Ancora tutto da scrivere', 'Tocca + per aggiungere il primo ricordo: una foto, due righe, un posto.') : ''}
        ${rollHTML(v, roll, e)}
        ${blocks.length ? '<p class="trip-end">Fine del viaggio, per ora.</p>' : ''}
      </div>
      <button class="fab" data-action="add-block" data-id="${esc(v.id)}" aria-label="Aggiungi un ricordo">${ico.plus}</button>
    </article>`;
}

/* ───────── Storia ───────── */
/* ───────── La canzone del viaggio ─────────
   Un disco che esce dalla sua copertina: si tocca e gira mentre suona. Continua scorrendo la pagina (il disco piccolo
   sta nella barra in alto) e si ferma cambiando pagina. */
function canzoneHTML(v) {
  const c = v.canzone;
  if (!c?.anteprima) return '';
  return `
    <section class="canzone" data-canzone="${esc(c.id)}">
      <button class="cz-su" type="button" data-action="canzone-suona" data-id="${esc(v.id)}">
        <span class="cz-disegno" aria-hidden="true">
          <span class="disco"><i style="background-image:url('${esc(c.mini)}')"></i></span>
          <img class="cz-copertina" src="${esc(c.copertina)}" alt="" width="92" height="92">
          <span class="cz-tasto">${ico.suona}${ico.pausa}</span>
        </span>
        <span class="cz-testo"><span class="kicker">La nostra canzone</span><b>${esc(c.titolo)}</b><small>${esc(c.artista)}</small></span>
      </button>
      <p class="cz-intera">Per sentirla tutta <a href="${esc(safeUrl(c.link))}" target="_blank" rel="noopener">Apple Music</a><a href="${esc(suSpotify(c))}" target="_blank" rel="noopener">Spotify</a></p>
    </section>`;
}
// mette la pagina d'accordo con quello che sta suonando, senza ridisegnarla
function accordaCanzone(r = parse()) {
  const c = r.view === 'viaggio' ? trovaViaggio(r.id)?.canzone : null;
  if (sheet.hidden && statoDi(c) === 'ferma') ferma(); // cambiando pagina, o chiudendo la ricerca, la musica smette
  document.body.style.setProperty('--giro-da', `${-(secondi() % 4).toFixed(2)}s`); // ridisegnando, il disco riprende da dove era
  document.querySelectorAll('[data-canzone]').forEach((x) => {
    const s = x.dataset.canzone === String(c?.id) ? statoDi(c) : statoDi({ id: Number(x.dataset.canzone) });
    x.classList.toggle('carica', s === 'carica');
    x.classList.toggle('suona', s === 'suona');
    const b = x.matches('button') ? x : x.querySelector('.cz-su');
    b?.setAttribute('aria-pressed', s !== 'ferma');
  });
  const d = topbar.querySelector('.tb-disco');
  d.hidden = statoDi(c) === 'ferma';
  if (c) d.firstElementChild.style.backgroundImage = `url("${c.mini}")`;
}
alCambio(() => accordaCanzone(), () => toast('Non riesco a farla partire, riprova'));

// cercare una canzone: si scrive, si ascolta un pezzo toccando la copertina, si sceglie toccando il titolo
function openCanzone(v) {
  const ora = v.canzone;
  openSheet({
    title: 'La nostra canzone',
    intera: true,
    sub: ora ? '' : `Quella che vi ricorda ${v.citta}.`,
    body: `
      ${ora ? `<div class="cz-ora"><img src="${esc(ora.mini)}" alt="" width="52" height="52"><span><b>${esc(ora.titolo)}</b><small>${esc(ora.artista)}</small></span><button class="btn-link" type="button" data-togli>Togli</button></div>` : ''}
      <label class="field"><span class="sr-only">Cerca una canzone</span><input id="czCerca" type="search" placeholder="Titolo o cantante" autocomplete="off" autocorrect="off" enterkeyhint="search"></label>
      <div class="cz-elenco" id="czElenco" aria-live="polite"></div>`,
    onMount(el) {
      const campo = el.querySelector('#czCerca'), elenco = el.querySelector('#czElenco');
      let trovate = [], timer, corsa = null;
      const cerca = async () => {
        const q = campo.value.trim();
        corsa?.abort();
        if (q.length < 2) { elenco.innerHTML = ''; return; }
        const questa = corsa = new AbortController();
        elenco.classList.add('attesa');
        try {
          trovate = await cercaCanzoni(q, questa.signal);
          if (questa !== corsa) return;
          elenco.innerHTML = trovate.length ? trovate.map((c, i) => `
            <div class="cz-riga">
              <button class="cz-prova" type="button" data-canzone="${esc(c.id)}" data-prova="${i}" aria-label="Ascolta un pezzo di ${esc(c.titolo)}"><img src="${esc(c.mini)}" alt="" width="52" height="52" loading="lazy"><span class="cz-tasto">${ico.suona}${ico.pausa}</span></button>
              <button class="cz-scegli" type="button" data-scegli="${i}"><span><b>${esc(c.titolo)}</b><small>${esc(c.artista)}</small></span>${ico.plus}</button>
            </div>`).join('') : '<p class="cz-nulla">Non trovo niente. Prova con il titolo e il cantante.</p>';
        } catch (e) {
          if (e.name === 'AbortError') return;
          console.warn(e);
          elenco.innerHTML = '<p class="cz-nulla">La ricerca non risponde. Controlla la connessione.</p>';
        }
        elenco.classList.remove('attesa');
      };
      campo.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(cerca, 380); });
      campo.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        clearTimeout(timer);
        cerca();
        campo.blur(); // chiude la tastiera e lascia vedere i risultati
      });
      const salva = (canzone, detto) => {
        ferma();
        store.update('viaggi', v.id, { canzone });
        closeSheet();
        toast(detto);
      };
      el.querySelector('[data-togli]')?.addEventListener('click', () => salva(null, 'Canzone tolta'));
      elenco.addEventListener('click', (e) => {
        const p = e.target.closest('[data-prova]'), s = e.target.closest('[data-scegli]');
        if (p) suona(trovate[p.dataset.prova]);
        else if (s) salva(trovate[s.dataset.scegli], 'Canzone aggiunta');
      });
      if (!ora) campo.focus();
    },
  });
}

const dataStoria = (s) => (s.soloMese ? cap(fmt(s.data, { month: 'long', year: 'numeric' })) : fmt(s.data, LUNGA));

// in fondo alla Storia: voi due sopra il prossimo momento da scrivere, e "continua…"
function continuaHTML() {
  const f = state.coppia?.continua;
  if (!f?.url) return '';
  return `<div class="continua${f.sx ? ' da-sx' : f.dx ? ' da-dx' : ''}" style="--rap:${(f.h / f.w).toFixed(4)}">
      <p>continua<i>.</i><i>.</i><i>.</i></p><img src="${esc(f.url)}" alt="Voi due" width="${Number(f.w)}" height="${Number(f.h)}" decoding="async">
    </div>`;
}
// la scena si anima la prima volta che arriva sullo schermo, poi resta ferma finché non si cambia pagina
let continuaVista = false;
function avviaContinua(view) {
  if (view !== 'storia') { continuaVista = false; return; }
  const c = app.querySelector('.continua');
  if (!c || continuaVista || reduceMotion || !('IntersectionObserver' in window)) return;
  c.classList.add('attesa');
  const io = new IntersectionObserver(([x]) => {
    if (!x.isIntersecting) return;
    io.disconnect();
    continuaVista = true;
    c.classList.replace('attesa', 'arriva');
  }, { threshold: 0.45 });
  io.observe(c);
}

function viewStoria() {
  const items = [...state.storia].sort((a, b) => (a.data || '').localeCompare(b.data || '') || ms(a.creato) - ms(b.creato));
  const e = ui.edit;
  return `
    <section class="page">
      <header class="head-row">
        <div>
          <p class="kicker">Da quel giorno</p>
          <h1 class="display">La nostra storia</h1>
        </div>
        ${items.length ? `<button class="pill-btn" data-action="toggle-edit">${e ? 'Fine' : 'Modifica'}</button>` : ''}
      </header>
      ${items.length ? `<ol class="timeline">${items.map((s) => `
        <li>
          <p class="kicker">${esc(dataStoria(s))}</p>
          <h3>${esc(s.titolo)}</h3>
          ${s.testo ? `<div class="tl-text">${paragrafi(s.testo)}</div>` : ''}
          ${s.foto ? photo(s.foto, s.titolo, { zoom: true }) : ''}
          ${e ? tools([['storia-edit', ico.pencil, 'Modifica', `data-id="${esc(s.id)}"`], ['storia-del', ico.trash, 'Elimina', `data-id="${esc(s.id)}"`]]) : ''}
        </li>`).join('')}</ol>`
        : empty('Scrivete il primo capitolo', 'Il primo messaggio, il primo appuntamento, il primo viaggio: un momento alla volta.')}
      ${items.length ? continuaHTML() : ''}
      ${plusRow('Aggiungi un momento', 'storia-new')}
    </section>`;
}

/* ───────── Insieme ───────── */
function viewInsieme() {
  preparaFacce();
  const liste = listeAttuali();
  const ids = new Set(liste.map((l) => l.id));
  const tutte = state.voci.filter((x) => ids.has(x.lista));
  const fatte = tutte.filter((x) => x.fatto).length;
  const totale = tutte.length;
  const e = ui.edit;
  return `
    <section class="page">
      <header class="head-row">
        <div>
          <p class="kicker">Da vivere insieme</p>
          <h1 class="display">Insieme</h1>
        </div>
        <div class="head-azioni">
          <button class="piu-btn chiaro" data-action="toggle-edit" aria-label="${e ? 'Fine' : 'Modifica'}">${e ? ico.check : ico.pencil}</button>
          ${piuAlto('insieme')}
        </div>
      </header>
      ${totale ? `<div class="together-summary">
        <span class="ring" style="--p:${(fatte / totale) * 100}"></span>
        <p><b>${fatte} di ${totale} fatte</b>Posti, piatti e idee da vivere insieme</p>
      </div>` : '<p class="page-sub">Posti dove andare, piatti da provare, cose da fare: scrivetele qui e spuntatele insieme.</p>'}
      <div class="lists">
        ${liste.map((l) => {
          const voci = vociDi(l.id);
          const f = voci.filter((x) => x.fatto).length;
          const dl = `data-id="${esc(l.id)}"`;
          return `
          <div class="todo-group tint-${esc(COLORI_LISTE.includes(l.colore) ? l.colore : 'rosa')}">
            <div class="group-head"><h2>${esc(l.titolo)}</h2>${e
              ? tools([['lista-edit', ico.pencil, 'Rinomina lista', dl], ['lista-del', ico.trash, 'Elimina lista', dl]])
              : voci.length ? `<small>${f} di ${voci.length}</small>` : ''}</div>
            ${voci.length ? `<div class="bar"><i style="--w:${(f / voci.length) * 100}%"></i></div>` : ''}
            ${voci.map((x) => `
              <div class="todo-row">
                <button class="todo${x.fatto ? ' done' : ''}" data-action="todo" data-id="${esc(x.id)}" aria-pressed="${!!x.fatto}">
                  <span class="check">${ico.check}</span><span class="todo-text">${esc(x.testo)}</span>
                </button>
                ${e ? `<button class="todo-del" data-action="voce-del" data-id="${esc(x.id)}" aria-label="Elimina">${ico.x}</button>` : ''}
              </div>`).join('')}
            <button class="todo add" data-action="voce-new" data-lista="${esc(l.id)}"><span class="check">${ico.plus}</span><span>Aggiungi</span></button>
          </div>`;
        }).join('')}
      </div>
      ${plusRow('Nuova lista', 'lista-new', 'style="margin-top:18px"')}
    </section>`;
}

/* ───────── Lettere a tempo ───────── */
// Ogni lettera ha due parti: la busta (collezione "lettere": giorno, scritta, chi l'ha scritta), che vedono entrambi,
// e il testo ("lettere_testi"), che il database fa leggere all'altra persona solo dal giorno scelto.
const mia = (l) => l.autore === store.uid();
const apribile = (l) => !!l.apre && l.apre <= oggiISO();
const leggibile = (l) => mia(l) || apribile(l);
const trovaLettera = (id) => state.lettere.find((l) => l.id === id);
const lettereOrdinate = () => [...state.lettere].sort((a, b) => (a.apre || '').localeCompare(b.apre || '') || ms(a.creato) - ms(b.creato));
const altroNome = () => nomeDi(Object.keys(state.membri || {}).find((u) => u !== store.uid()));
const giornoTs = (t) => (ms(t) ? new Date(ms(t)).toLocaleDateString('it-IT', LUNGA) : '');
const fraQuanto = (s) => { const n = fraGiorni(s); return n <= 0 ? 'oggi' : n === 1 ? 'domani' : `tra ${n} giorni`; };
const giornoIntero = (s) => fmt(s, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

// testi già scaricati: id → { testo } oppure 'carico' | 'chiusa' | 'errore'
const testi = new Map();
let testiDi = null;
const appenaAperte = new Set();
let daRivelare = null;
function testoDi(l) {
  if (testiDi !== store.uid()) { testi.clear(); testiDi = store.uid(); }
  const t = testi.get(l.id);
  if (t === undefined || t === 'errore') {
    testi.set(l.id, 'carico');
    store.get('lettere_testi', l.id)
      .then((d) => testi.set(l.id, { testo: d?.testo || '' }))
      .catch((e) => { console.warn(e); testi.set(l.id, e?.code === 'permission-denied' ? 'chiusa' : 'errore'); })
      .finally(scheduleRender);
    return 'carico';
  }
  return t;
}

// la persona ritagliata che spunta dalle sue lettere (si sceglie nelle Impostazioni)
const figuraDi = (u) => { const f = state.membri?.[u]?.figura; return f?.url ? f : null; };
const figuraLettera = (l) => (l.figura?.url ? l.figura : figuraDi(l.autore)); // una lettera può averne una tutta sua (quella del giro)

// la busta disegnata: lembo, sigillo con la &, francobollo con i giorni che mancano; dentro, chi l'ha scritta
function busta(l, { azione = '', figura = null } = {}) {
  if (!l) return '<div class="busta"><span class="b-foglio"></span><span class="b-tasca"></span><span class="b-lembo"><i></i></span><span class="b-sigillo">&amp;</span></div>';
  const m = mia(l);
  const ok = apribile(l);
  const nome = nomeDi(l.autore);
  const altro = altroNome();
  const piccolo = m ? (altro ? `Per ${altro}` : 'La tua lettera') : nome ? `Da ${nome}` : 'Per te';
  const titolo = l.busta || (m ? 'Una lettera' : 'Una lettera per te');
  const n = fraGiorni(l.apre);
  const bollo = ok
    ? `<b class="parola">${l.apre === oggiISO() ? 'Oggi' : m ? 'Pronta' : 'Per te'}</b>`
    : `<b${n > 99 ? ' class="lungo"' : ''}>${n}</b><small>${n === 1 ? 'giorno' : 'giorni'}</small>`;
  const tag = azione ? 'button' : 'div';
  return `
    <${tag} class="busta${ok && !m && !l.aperta ? ' pronta' : ''}" ${azione}>
      <span class="b-foglio"></span>
      ${figura ? `<span class="b-figura" style="--testa:${Number(figura.testa) || 0.5};--alta:${figura.w && figura.h ? (figura.h / figura.w).toFixed(3) : 1.1}"><span><img src="${esc(figura.url)}" alt=""></span></span><span class="b-ombra"></span>` : ''}
      <span class="b-tasca"></span>
      <span class="b-lembo"><i></i></span>
      <span class="b-sigillo">&amp;</span>
      <span class="b-bollo"><span>${bollo}</span></span>
      <span class="b-scritta"><small>${esc(piccolo)}</small><span>${esc(titolo)}</span></span>
    </${tag}>`;
}
const bustaMini = (aperta) => `<svg class="lr-busta" viewBox="0 0 52 36" aria-hidden="true"><rect class="c" x="1" y="1" width="50" height="34" rx="5"/><path class="l" d="M2.5 3.5 26 21 49.5 3.5"/>${aperta ? '' : '<circle class="s" cx="26" cy="20.5" r="5.5"/>'}</svg>`;

const lettereInArrivo = () => lettereOrdinate().filter((l) => !mia(l) && (!apribile(l) || !l.aperta));

// in Home, sempre allo stesso posto (subito sotto i giorni insieme) e sempre con le stesse tre cose:
// a che punto siamo, scriverne una, vederle tutte. Dietro la busta è affacciata l'altra persona.
function sezioneLettere() {
  const nome = altroNome();
  const perMe = lettereInArrivo();
  const l = perMe.find(apribile) || perMe[0] || lettereOrdinate().find((x) => mia(x) && !apribile(x)) || null;
  const pronta = !!l && !mia(l) && apribile(l);
  const titolo = !l ? 'Nessuna lettera'
    : mia(l) ? `La tua lettera${nome ? ` per ${nome}` : ''}`
    : pronta ? `È arrivata una lettera${nome ? ` da ${nome}` : ''}` : `Una lettera${nome ? ` da ${nome}` : ' per te'}`;
  const sotto = !l ? `Scrivine una${nome ? ` a ${nome}` : ''} e scegli quando si aprirà`
    : pronta ? l.busta || 'Puoi aprirla adesso' : `Si apre ${fraQuanto(l.apre)}`;
  const figura = l && !mia(l) ? figuraLettera(l) : figuraDi(Object.keys(state.membri || {}).find((u) => u !== store.uid()));
  const n = state.lettere.length;
  const dentro = `
      <span class="lc-testo">
        <span class="lc-titolo">${esc(titolo)}</span>
        <span class="lc-sotto">${esc(sotto)}</span>
        ${pronta ? '<span class="lc-apri">Aprila</span>' : ''}
      </span>
      <span class="lc-busta">
        ${figura ? `<span class="lc-figura" style="--testa:${Number(figura.testa) || 0.5}"><img src="${esc(figura.url)}" alt=""></span>` : ''}
        <span class="lc-scala">${busta(l)}</span>
      </span>`;
  return `
    <h2 class="section-label">Lettere</h2>
    <div class="lettere-casa">
      ${l ? `<a class="lc-su" href="#/lettere/${esc(l.id)}">${dentro}</a>` : `<button class="lc-su" type="button" data-action="lettera-new">${dentro}</button>`}
      <div class="lc-azioni">
        <button type="button" data-action="lettera-new">${ico.pencil}Scrivi</button>
        <a href="#/lettere">${ico.busta}Tutte${n ? ` (${n})` : ''}</a>
      </div>
    </div>`;
}

function rigaLettera(l) {
  const m = mia(l);
  const ok = apribile(l);
  const aperta = l.aperta || appenaAperte.has(l.id);
  const n = fraGiorni(l.apre);
  const titolo = l.busta || (m ? 'Una lettera' : 'Una lettera per te');
  let sotto, stato, cls;
  if (!ok) { sotto = `Si apre il ${fmt(l.apre, LUNGA)}`; stato = n === 1 ? 'Domani' : `${n} giorni`; cls = 'chiusa'; }
  else if (!aperta) { sotto = m ? 'Pronta, non ancora aperta' : 'Puoi aprirla adesso'; stato = m ? 'Pronta' : 'Aprila'; cls = 'pronta'; }
  else { sotto = ms(l.aperta) ? `Aperta il ${giornoTs(l.aperta)}` : 'Aperta'; stato = ''; cls = 'aperta'; }
  return `
    <a class="lettera-riga ${cls}" href="#/lettere/${esc(l.id)}">
      ${bustaMini(cls === 'aperta')}
      <span class="lr-testo"><b>${esc(titolo)}</b><small>${esc(sotto)}</small></span>
      ${stato ? `<span class="lr-stato">${esc(stato)}</span>` : ico.avanti}
    </a>`;
}

function viewLettere() {
  const tutte = lettereOrdinate();
  const perMe = tutte.filter((l) => !mia(l));
  const daMe = tutte.filter(mia);
  const altro = altroNome();
  // prima quelle da aprire, poi le sigillate, in fondo le già lette (le più recenti prima)
  const ordina = (lista) => [
    ...lista.filter((l) => apribile(l) && !l.aperta),
    ...lista.filter((l) => !apribile(l)),
    ...lista.filter((l) => apribile(l) && l.aperta).reverse(),
  ];
  return `
    <section class="page lettere">
      <a class="indietro" href="#/" data-back>${ico.back}<span>Noi</span></a>
      <header>
        <p class="kicker">Da aprire più avanti</p>
        <h1 class="display">Lettere</h1>
        <p class="page-sub">Scrivi qualcosa e scegli il giorno in cui si potrà aprire. Fino ad allora ${altro ? esc(altro) : 'l’altra persona'} vedrà solo la busta.</p>
      </header>
      ${perMe.length ? `<h2 class="section-label">Per te</h2><div class="lettere-elenco">${ordina(perMe).map(rigaLettera).join('')}</div>` : ''}
      ${daMe.length ? `<h2 class="section-label">Scritte da te</h2><div class="lettere-elenco">${ordina(daMe).map(rigaLettera).join('')}</div>` : ''}
      ${tutte.length ? '' : empty('Ancora nessuna lettera', 'La prima potrebbe aprirsi al vostro anniversario, a Natale o tra un anno esatto.')}
      ${plusRow('Scrivi una lettera', 'lettera-new', 'style="margin-top:22px"')}
    </section>`;
}

function viewLettera({ id }) {
  const l = trovaLettera(id);
  const indietro = `<a href="#/lettere" class="back-btn glass" data-back aria-label="Torna indietro">${ico.back}</a>`;
  if (!l) return `<section class="lettera-pagina">${indietro}<div class="busta-palco"><h1 class="lp-titolo">Questa lettera non c’è più</h1></div></section>`;
  const m = mia(l);
  const nome = nomeDi(l.autore);
  const titolo = l.busta || (m ? 'Una lettera' : 'Una lettera per te');

  // ancora sigillata: solo la busta e quanto manca
  if (!leggibile(l)) {
    return `
      <section class="lettera-pagina">
        ${indietro}
        <div class="busta-palco">
          ${busta(l)}
          <p class="lp-kicker">${nome ? `Da ${esc(nome)}` : 'Per te'}</p>
          <h1 class="lp-titolo">${esc(titolo)}</h1>
          <p class="lp-quando">Si apre ${fraQuanto(l.apre)}, ${esc(giornoIntero(l.apre))}</p>
          <p class="lp-nota">Fino ad allora resta sigillata: nemmeno l’app può leggerla.</p>
        </div>
      </section>`;
  }

  // pronta ma non ancora aperta: la si apre toccando il sigillo
  if (!m && !l.aperta && !appenaAperte.has(l.id)) {
    testoDi(l); // intanto la scarica, così si apre subito
    return `
      <section class="lettera-pagina">
        ${indietro}
        <div class="busta-palco">
          ${busta(l, { azione: `data-action="lettera-apri" data-id="${esc(l.id)}" aria-label="Apri la lettera"`, figura: figuraLettera(l) })}
          <p class="lp-kicker">${nome ? `Da ${esc(nome)}` : 'Per te'}</p>
          <h1 class="lp-titolo">${esc(titolo)}</h1>
          <button class="btn-apri" type="button" data-action="lettera-apri" data-id="${esc(l.id)}">Apri la lettera</button>
        </div>
      </section>`;
  }

  const t = testoDi(l);
  const corpo = typeof t === 'object' ? (t.testo ? paragrafi(t.testo) : '<p class="f-vuota">La lettera è vuota.</p>')
    : t === 'carico' ? '<p class="f-attesa"><i></i><i></i><i></i></p>'
    : t === 'chiusa' ? '<p class="f-vuota">Si apre a mezzanotte: ancora qualche istante.</p>'
    : `<p class="f-vuota">Non riesco a scaricarla. Controlla la connessione.</p><button class="btn-link" type="button" data-action="lettera-riprova" data-id="${esc(l.id)}">Riprova</button>`;
  const rivela = daRivelare === l.id;
  if (rivela) setTimeout(() => { if (daRivelare === l.id) daRivelare = null; }, 0);
  const aperta = l.aperta || appenaAperte.has(l.id);
  const figura = m ? null : figuraLettera(l); // chi scrive resta con te mentre leggi
  const nota = m
    ? aperta ? `${altroNome() ? esc(altroNome()) : 'L’altra persona'} l’ha aperta${ms(l.aperta) ? ` il ${esc(giornoTs(l.aperta))}` : ''}.`
      : apribile(l) ? 'È pronta: aspetta solo di essere aperta.' : `Si apre ${fraQuanto(l.apre)}, ${esc(giornoIntero(l.apre))}. Fino ad allora puoi ancora cambiarla.`
    : ms(l.aperta) ? `Aperta il ${esc(giornoTs(l.aperta))}.` : `Si può aprire dal ${esc(fmt(l.apre, LUNGA))}.`;
  return `
    <section class="lettera-pagina aperta${figura ? ' con-figura' : ''}${rivela ? ' appena' : ''}">
      ${indietro}
      ${m && !aperta ? `<button class="edit-btn glass" data-action="lettera-edit" data-id="${esc(l.id)}">Modifica</button>` : ''}
      ${figura ? `<div class="lt-figura"><img src="${esc((figura.pura || figura).url)}" alt=""></div>` : ''}
      <article class="lt">
        <header class="lt-testa">
          ${m ? `<p class="lt-kicker">${altroNome() ? `Per ${esc(altroNome())}` : 'La tua lettera'}</p>` : ''}
          ${l.busta ? `<h1 class="lt-titolo" style="--parola:${Math.max(l.busta.length > 30 ? 11 : 0, ...l.busta.split(/\s+/).map((p) => p.length))}">${esc(l.busta)}</h1>` : ''}
          ${ms(l.creato) ? `<p class="lt-data">${esc(giornoTs(l.creato))}</p>` : ''}
        </header>
        <div class="lt-testo">${corpo}</div>
        ${nome ? `<p class="lt-firma">${esc(nome)}</p>` : ''}
      </article>
      <p class="lp-meta">${nota}</p>
      ${m && !aperta ? `<button class="btn-danger lp-elimina" type="button" data-action="lettera-del" data-id="${esc(l.id)}">Elimina la lettera</button>` : ''}
    </section>`;
}

// l'apertura: il sigillo salta, il lembo si alza, il foglio esce dalla busta e chi l'ha scritta spunta fuori
async function apriLettera(id) {
  const l = trovaLettera(id);
  if (!l || !apribile(l) || mia(l)) return;
  const b = app.querySelector('.busta-palco .busta');
  if (b?.classList.contains('si-apre')) return;
  testoDi(l);
  const durata = b?.querySelector('.b-figura') ? 2700 : 1350; // con la figura serve il tempo di guardarla
  ui.holdUntil = Date.now() + durata + 1050;
  if (b && !reduceMotion) {
    b.classList.add('si-apre');
    setTimeout(() => coriandoli(b.querySelector('.b-sigillo')), 180);
    await new Promise((r) => setTimeout(r, durata));
  }
  appenaAperte.add(id);
  daRivelare = id;
  if (!l.aperta) store.update('lettere', id, { aperta: store.stamp() });
  ui.holdUntil = Date.now() + (durata > 1350 ? 1700 : 900); // lascia finire la comparsa delle parole
  transition('forward', () => { render(); scrollTo(0, 0); });
}

// giorni proposti quando si sceglie quando aprirla
function dateRapide() {
  const oggi = oggiISO();
  const anno = new Date().getFullYear();
  const prossimo = (m, g) => { let s = iso(new Date(anno, m, g)); if (s <= oggi) s = iso(new Date(anno + 1, m, g)); return s; };
  const out = [];
  const a = parseISO(state.coppia?.inizio);
  if (a) out.push(['Anniversario', prossimo(a.getMonth(), a.getDate())]);
  out.push(['Natale', prossimo(11, 25)], ['Capodanno', prossimo(0, 1)], ['San Valentino', prossimo(1, 14)]);
  const d = new Date(); d.setFullYear(d.getFullYear() + 1);
  out.push(['Tra un anno', iso(d)]);
  // prima le più vicine
  return out.sort((x, y) => x[1].localeCompare(y[1]));
}

function openLetteraEditor(l = null) {
  const oggi = oggiISO();
  const altro = altroNome();
  const rapide = dateRapide();
  const t = l ? testi.get(l.id) : null;
  const apre = l?.apre || rapide.find(([n]) => n === 'Anniversario')?.[1] || piuGiorni(oggi, 30);
  openSheet({
    title: l ? 'La tua lettera' : 'Nuova lettera',
    sub: `Fino al giorno scelto ${altro || 'l’altra persona'} vedrà solo la busta. Tu potrai rileggerla e cambiarla.`,
    form: { id: 'letteraForm', label: l ? 'Salva' : 'Sigilla' },
    body: `
      <form class="form" id="letteraForm" novalidate>
        <div class="field"><span>Si apre il</span>
          <div class="chips">${rapide.map(([nome, s]) => `<button type="button" class="chip-sugg" data-giorno="${s}" aria-pressed="${s === apre}">${esc(nome)} · ${esc(fmt(s, { day: 'numeric', month: 'short' }))}</button>`).join('')}</div>
          ${inp('apre', apre, `type="date" min="${oggi}" aria-label="Giorno in cui si apre"`)}
        </div>
        ${field('Sulla busta (facoltativo)', inp('busta', l?.busta, 'placeholder="Apri quando ti manco" maxlength="60" autocomplete="off" autocapitalize="sentences"'))}
        ${field('La lettera', area('testo', typeof t === 'object' && t ? t.testo : '', 'rows="10" placeholder="Amore mio,"'), 'campo-lettera')}
      </form>`,
    onMount(el) {
      const form = el.querySelector('#letteraForm');
      const segna = () => el.querySelectorAll('[data-giorno]').forEach((c) => c.setAttribute('aria-pressed', c.dataset.giorno === form.apre.value));
      el.querySelectorAll('[data-giorno]').forEach((c) => c.addEventListener('click', () => { form.apre.value = c.dataset.giorno; segna(); }));
      form.apre.addEventListener('input', segna);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const d = valori(form);
        if (!d.testo) { form.testo.focus(); toast('Scrivi qualcosa nella lettera'); return; }
        if (!d.apre || (d.apre < oggi && d.apre !== l?.apre)) { form.apre.focus(); toast('Scegli un giorno da oggi in poi'); return; }
        const id = l?.id || store.newId();
        const busta = { apre: d.apre, busta: d.busta || '' };
        store.batch([
          l ? { op: 'set', col: 'lettere', id, data: busta, merge: true }
            : { op: 'set', col: 'lettere', id, data: { ...busta, aperta: null, autore: store.uid(), creato: store.stamp() } },
          // apreIl: la mezzanotte di quel giorno, il momento da cui il database la lascia leggere
          { op: 'set', col: 'lettere_testi', id, data: { testo: d.testo, autore: store.uid(), apreIl: parseISO(d.apre) } },
        ]);
        testi.set(id, { testo: d.testo });
        closeSheet();
        toast(l ? 'Lettera aggiornata' : `Lettera sigillata · si apre ${fraQuanto(d.apre)}`);
      });
    },
  });
}

async function modificaLettera(id) {
  const l = trovaLettera(id);
  if (!l || !mia(l)) return;
  if (typeof testi.get(id) !== 'object') {
    try {
      const d = await store.get('lettere_testi', id);
      testi.set(id, { testo: d?.testo || '' });
    } catch (e) {
      console.warn(e);
      toast('Non riesco a scaricarla, riprova');
      return;
    }
  }
  openLetteraEditor(l);
}

function eliminaLettera(id) {
  const l = trovaLettera(id);
  if (!l || !mia(l) || !confirm('Eliminare questa lettera? Non si potrà recuperare.')) return;
  goBack('#/lettere');
  // si cancella appena tornati all'elenco, così la pagina della lettera non lampeggia vuota
  setTimeout(() => {
    store.batch([{ op: 'delete', col: 'lettere', id }, { op: 'delete', col: 'lettere_testi', id }]);
    testi.delete(id);
  }, 400);
}

/* ───────── foglio in basso (moduli) ───────── */
// Due tipi di foglio:
// - "menu": piccolo, dal basso (scelte rapide, senza tastiera);
// - "pagina": come le schede delle app iPhone, con Annulla · titolo · Salva in alto, per i moduli.
let scrollLock = null;
// Blocca lo scorrimento della pagina sotto il foglio senza spostarla
// (spostarla, su iPhone, solleva tutto ciò che è attaccato al fondo dello schermo).
function bloccaPagina() {
  if (scrollLock !== null) return;
  scrollLock = scrollY;
  document.documentElement.classList.add('locked');
}
function sbloccaPagina(ripristina = true) {
  if (scrollLock === null) return;
  const y = scrollLock;
  scrollLock = null;
  document.documentElement.classList.remove('locked');
  if (ripristina && Math.abs(scrollY - y) > 2) scrollTo(0, y);
}

function openSheet({ title, sub = '', body, onMount, form = null, intera = false }) {
  const wasOpen = !sheet.hidden && sheet.classList.contains('open');
  const pagina = !!form || intera; // "intera": a tutta pagina ma senza Salva
  sheet.classList.toggle('page', pagina);
  sheet.innerHTML = pagina
    ? `<div class="sheet-bar">
         <button type="button" class="bar-btn" data-sheet-close>Annulla</button>
         <h3 id="sheetTitle">${esc(title)}</h3>
         ${form ? `<button type="submit" class="bar-btn strong" form="${form.id}">${esc(form.label)}</button>` : '<span></span>'}
       </div>
       <p class="sheet-status" hidden></p>
       <div class="sheet-scroll">${sub ? `<p class="sheet-sub">${esc(sub)}</p>` : ''}${body}</div>`
    : `<div class="sheet-handle"></div><div class="sheet-scroll"><h3 id="sheetTitle">${esc(title)}</h3>${sub ? `<p class="sheet-sub">${esc(sub)}</p>` : ''}${body}</div>`;
  bloccaPagina();
  adattaAlloSchermo();
  const acc = document.body.style.getPropertyValue('--sheet-accent');
  sheet.style.setProperty('--accent', acc || '');
  sheet.classList.toggle('trip-accent', !!acc);
  if (!wasOpen) {
    sheet.hidden = backdrop.hidden = false;
    sheet.getBoundingClientRect();
    sheet.classList.add('open');
    backdrop.classList.add('open');
  } else {
    sheet.querySelector('.sheet-scroll').animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }
  onMount?.(sheet);
}

function closeSheet() {
  if (sheet.hidden) return;
  sheet.classList.remove('open');
  backdrop.classList.remove('open');
  document.activeElement?.blur?.();
  setTimeout(() => {
    if (sheet.classList.contains('open')) return;
    sheet.hidden = backdrop.hidden = true;
    sheet.innerHTML = '';
    sbloccaPagina();
    accordaCanzone();
  }, 420);
}

backdrop.addEventListener('click', closeSheet);
sheet.addEventListener('click', (e) => { if (e.target.closest('[data-sheet-close]')) closeSheet(); });

// il foglio si chiude trascinandolo giù dalla maniglia o dalla barra in alto
let sheetY = null;
sheet.addEventListener('touchstart', (e) => {
  if (!e.target.closest('.sheet-handle, #sheetTitle, .sheet-bar') || e.target.closest('button')) return;
  sheetY = e.touches[0].clientY;
  sheet.style.transition = 'none';
}, { passive: true });
sheet.addEventListener('touchmove', (e) => {
  if (sheetY === null) return;
  sheet.style.transform = `translateY(${Math.max(0, e.touches[0].clientY - sheetY)}px)`;
}, { passive: true });
sheet.addEventListener('touchend', (e) => {
  if (sheetY === null) return;
  const dy = e.changedTouches[0].clientY - sheetY;
  sheetY = null;
  sheet.style.transition = '';
  sheet.style.transform = '';
  if (dy > 90) closeSheet();
});

// Il foglio "pagina" occupa esattamente lo spazio visibile: con la tastiera aperta si accorcia
// invece di farsi spingere. Quando la tastiera si chiude, iPhone a volte lascia la pagina spostata
// (e la barra in basso sollevata): la si rimette a posto.
function adattaAlloSchermo() {
  const vv = window.visualViewport;
  const h = vv ? vv.height : innerHeight;
  const top = vv ? vv.offsetTop : 0;
  document.documentElement.style.setProperty('--vv-h', `${h}px`);
  document.documentElement.style.setProperty('--vv-top', `${top}px`);
}
if (window.visualViewport) {
  const vv = window.visualViewport;
  let tastieraAperta = false;
  const fit = () => {
    adattaAlloSchermo();
    const aperta = vv.height < innerHeight - 120;
    if (tastieraAperta && !aperta && scrollLock === null) scrollTo(scrollX, scrollY);
    tastieraAperta = aperta;
  };
  vv.addEventListener('resize', fit);
  vv.addEventListener('scroll', fit);
}
document.addEventListener('focusout', () => {
  setTimeout(() => {
    const a = document.activeElement;
    if (a && a.matches?.('input, textarea')) return;
    if (scrollLock === null) scrollTo(scrollX, scrollY);
    adattaAlloSchermo();
  }, 80);
});

const field = (label, input, cls = '') => `<label class="field ${cls}"><span>${label}</span>${input}</label>`;
const inp = (name, value = '', attrs = '') => `<input name="${name}" value="${esc(value)}" ${attrs}>`;
const area = (name, value = '', attrs = '') => `<textarea name="${name}" ${attrs}>${esc(value)}</textarea>`;
const valori = (form) => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
const submitBtn = (label) => `<button class="btn-primary" type="submit">${label}</button>`;

// Mentre si salva: il pulsante si disattiva e sotto la barra compare cosa sta succedendo
function busy(form, label) {
  const btn = document.querySelector(`button[form="${form.id}"]`) || form.querySelector('[type=submit]');
  const status = sheet.querySelector('.sheet-status');
  const orig = btn.textContent;
  btn.disabled = true;
  const set = (t) => {
    if (status) { status.hidden = false; status.textContent = t; } else btn.textContent = t;
  };
  set(label);
  return {
    set,
    done: () => { btn.disabled = false; btn.textContent = orig; if (status) status.hidden = true; },
  };
}

// scelta foto con anteprime: tiene le foto già salvate e quelle nuove dal telefono
function picker(container, existing = [], { multiple = true, alCambio = null } = {}) {
  const items = existing.filter(Boolean).map((f) => ({ f }));
  const draw = () => {
    container.innerHTML = items.map((it, i) => `
      <div class="pick-tile"><img src="${esc(it.f ? it.f.thumb || it.f.url : it.url)}" alt=""><button type="button" data-rm="${i}" aria-label="Togli">${ico.x}</button></div>`).join('')
      + `<label class="pick-add">${ico.plus}<span>${items.length ? (multiple ? 'Altre' : 'Cambia') : 'Scegli'}</span><input type="file" accept="image/*" ${multiple ? 'multiple' : ''} hidden></label>`;
    alCambio?.(items);
  };
  container.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rm]');
    if (!rm) return;
    const [it] = items.splice(Number(rm.dataset.rm), 1);
    if (it?.url) URL.revokeObjectURL(it.url);
    draw();
  });
  container.addEventListener('change', (e) => {
    if (e.target.type !== 'file') return;
    const files = [...e.target.files];
    if (!files.length) return;
    if (!multiple) items.splice(0, items.length);
    files.forEach((file) => items.push({ file, url: URL.createObjectURL(file) }));
    draw();
  });
  draw();
  return {
    items,
    nuovi: () => items.filter((it) => it.file).map((it) => it.file),
    rimossi: () => existing.filter((f) => f && !items.some((it) => it.f === f)),
    open: () => container.querySelector('input[type=file]')?.click(),
  };
}

// carica le foto nuove mantenendo l'ordine scelto
async function risolviFoto(pk, cartella, onProgress) {
  const files = pk.nuovi();
  const nuove = files.length ? await caricaTante(files, cartella, onProgress) : [];
  let k = 0;
  return pk.items.map((it) => (it.f ? it.f : nuove[k++]));
}

function pickFiles(multiple = true) {
  return new Promise((resolve) => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = 'image/*';
    i.multiple = multiple;
    i.hidden = true;
    document.body.appendChild(i);
    i.addEventListener('change', () => { resolve([...i.files]); i.remove(); }, { once: true });
    i.click();
  });
}

const percent = (x) => `${Math.round(x * 100)}%`;

/* ───────── il nome dietro di voi: anteprima nella scheda del viaggio ───────── */
// misure della copertina su questo telefono, e dove finiscono i pulsanti in cima
function misureCopertina() {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;visibility:hidden;width:100vw;height:min(84svh,780px);padding-top:var(--safe-t);box-sizing:border-box';
  document.body.appendChild(d);
  const vista = { w: Math.min(d.offsetWidth, 480), h: d.offsetHeight, alto: parseFloat(getComputedStyle(d).paddingTop) + 60 };
  d.remove();
  return vista;
}

function editorDietro(box, leggiNome) {
  const vista = misureCopertina();
  let giro = 0, st = null; // st: { foto, tela, persone, d, acceso, fase, testo, attesa, mosso }
  const nome = () => leggiNome() || 'Il viaggio';
  const mostraFoto = () => st.foto || st.f?.url;

  function disegna() {
    box.hidden = !st;
    if (!st) { box.innerHTML = ''; return; }
    const on = st.acceso && st.d;
    box.innerHTML = `
      <div class="dv-vista profonda pronta ferma${on ? '' : ' spenta'}" style="--alta:calc(var(--largo) * ${(vista.h / vista.w).toFixed(3)});${on ? stileDietro(st.d, nome()) : ''}">
        ${conCielo(photo(mostraFoto()), on && st.d, mostraFoto())}
        ${on ? `<div class="hero-dietro">${righeNome(nome())}</div>` : `<div class="dv-basso" style="--em:${parolaLunga(nome()).toFixed(2)}">${esc(nome())}</div>`}
        ${st.fase === 'cerca' ? '<span class="dv-giro"></span>' : ''}
      </div>
      <div class="dv-lato">
        <label class="check-row"><input type="checkbox" name="dietro" ${st.acceso ? 'checked' : ''} ${st.fase === 'nessuno' ? 'disabled' : ''}> Nome dietro di voi</label>
        <p class="hint" role="status">${esc(st.testo || '')}</p>
        ${on ? `<div class="dv-tasti"><button type="button" class="chip-btn" data-su="-1">Più su</button><button type="button" class="chip-btn" data-su="1">Più giù</button></div>` : ''}
        ${st.fase === 'errore' ? '<button type="button" class="btn-link left" data-riprova>Riprova</button>' : ''}
      </div>`;
    if (on) {
      const p = st.persone || Object.assign(new Image(), { src: st.d.url, alt: '' });
      p.className = 'hero-persone';
      box.querySelector('.dv-vista').append(p);
    }
  }
  const SPOSTA = 'Trascina il nome nell\'anteprima, su o giù.';

  // sorgente: funzione che dà il file della foto (nuova, o quella già salvata)
  function cerca(sorgente) {
    const io = ++giro, mio = st;
    Object.assign(st, { fase: 'cerca', acceso: true, d: null, testo: 'Vi cerco nella foto…' });
    const scrivi = (t) => { mio.testo = t; const p = io === giro && box.querySelector('.hint'); if (p) p.textContent = t; };
    st.attesa = (async () => {
      try {
        const c = await apriFoto(await sorgente());
        const persone = await ritaglia(c, (s) => scrivi(s.lavoro ? 'Vi cerco nella foto…' : `Solo la prima volta scarico lo strumento · ${percent(s.scaricato)}`));
        if (io !== giro) return;
        Object.assign(mio, { persone, nuovo: true, rap: c.height / c.width });
        colloca();
      } catch (ex) {
        console.warn('Nome dietro di voi:', ex);
        if (io !== giro) return;
        Object.assign(mio, { fase: 'errore', acceso: false, testo: 'Non ci sono riuscito, forse manca la rete. Puoi salvare lo stesso: il nome resta in basso.' });
      }
      disegna();
    })();
    disegna();
  }
  function colloca() {
    const p = posto(st.persone, nome(), vista);
    if (!p) { Object.assign(st, { fase: 'nessuno', acceso: false, d: null, testo: 'Qui non trovo persone: il nome resta in basso.' }); return; }
    Object.assign(st, {
      fase: 'ok', d: { ...p, rap: st.rap }, acceso: true, testo: SPOSTA,
    });
  }
  const sposta = (y) => {
    st.d.y = Math.max(st.d.min, Math.min(st.d.max, y));
    st.mosso = true;
    box.querySelector('.dv-vista').style.setProperty('--y', st.d.y);
  };

  box.addEventListener('change', (e) => {
    if (e.target.name !== 'dietro') return;
    st.acceso = e.target.checked;
    if (st.acceso && !st.d) { cerca(st.sorgente); return; }
    if (!st.acceso) { if (st.fase === 'cerca') { giro++; st.fase = ''; } st.testo = 'Il nome resta in basso, come sempre.'; } else st.testo = SPOSTA;
    disegna();
  });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-su]');
    if (b) sposta(st.d.y + Number(b.dataset.su) * 0.012);
    if (e.target.closest('[data-riprova]')) cerca(st.sorgente);
  });
  // trascinare il nome nell'anteprima
  let presa = null;
  box.addEventListener('pointerdown', (e) => {
    const n = e.target.closest('.hero-dietro');
    if (!n) return;
    n.setPointerCapture(e.pointerId);
    const v = box.querySelector('.dv-vista');
    presa = { da: e.clientY, y: st.d.y, alta: Math.max(v.clientHeight, v.clientWidth * st.d.rap) };
  });
  box.addEventListener('pointermove', (e) => { if (presa) sposta(presa.y + (e.clientY - presa.da) / presa.alta); });
  ['pointerup', 'pointercancel'].forEach((t) => box.addEventListener(t, () => { presa = null; }));
  box.addEventListener('touchmove', (e) => { if (presa) e.stopPropagation(); }, { passive: true });

  return {
    // la copertina scelta: { f } già salvata, { file, url } nuova, niente se tolta
    foto(it) {
      giro++;
      if (!it) { st = null; disegna(); return; }
      if (it.file) { st = { foto: it.url, sorgente: () => it.file }; cerca(st.sorgente); return; }
      const d = it.f.dietro;
      st = {
        f: it.f, d: d ? { ...d } : null, acceso: !!d, testo: d ? SPOSTA : 'Se in questa foto ci siete voi, il nome può passarvi dietro.',
        sorgente: () => scaricaFoto(it.f.url),
      };
      if (it.f.dietro === undefined) cerca(st.sorgente); // copertina di prima di questa funzione: ci si prova da soli una volta
      else disegna();
    },
    nome() {
      if (!st) return;
      if (st.persone && st.fase === 'ok' && !st.mosso) { const acceso = st.acceso; colloca(); if (!acceso) st.acceso = false; }
      disegna();
    },
    // da salvare dentro la copertina: null se l'effetto è spento
    async salva(cartella, dico) {
      if (st?.fase === 'cerca') { dico('Preparo il nome dietro di voi…'); await st.attesa; }
      if (st?.fase === 'errore' && st.f?.dietro === undefined) return undefined; // mancava la rete: ci riprova la prossima volta
      if (!st?.acceso || !st.d) return null;
      const { y, rid, giu = 0, min, max, rap } = st.d;
      const dati = { y, rid, giu, min, max, rap };
      if (!st.nuovo) return { ...dati, url: st.d.url, path: st.d.path };
      return { ...dati, ...await caricaTela(fascia(st.persone, st.d, nome(), vista), (x) => dico(`Carico il ritaglio · ${percent(x)}`), cartella) };
    },
  };
}

/* ───────── editor dei viaggi ───────── */
function openTripEditor(v = null) {
  const isNew = !v;
  const t = v || {};
  const scelto = t.accentoManuale ? t.accento : 'auto';
  openSheet({
    title: isNew ? 'Nuovo viaggio' : 'Viaggio',
    form: { id: 'tripForm', label: isNew ? 'Crea' : 'Salva' },
    sub: isNew ? 'Basta il nome: il resto potete aggiungerlo quando volete.' : '',
    body: `
      <form class="form" id="tripForm" novalidate>
        ${field('Dove', inp('citta', t.citta, 'required placeholder="Vienna" autocapitalize="words"'))}
        ${field('Paese (facoltativo)', inp('paese', t.paese, 'placeholder="Austria" autocapitalize="words"'))}
        <div class="field-row">
          ${field('Dal', inp('dal', t.dal, 'type="date"'))}
          ${field('Al', inp('al', t.al, 'type="date"'))}
        </div>
        ${field('Una frase che lo racconta (facoltativa)', inp('sottotitolo', t.sottotitolo, 'placeholder="Caffè, musei e neve a sorpresa"'))}
        <div class="field"><span>Copertina</span><div class="picker" id="coverPicker"></div><div class="dietro-box" id="coverDietro" hidden></div></div>
        <div class="field"><span>Colore del viaggio</span>
          <div class="swatches">
            <label class="swatch auto" title="Preso dalla copertina"><input type="radio" name="accento" value="auto" ${scelto === 'auto' ? 'checked' : ''}><span>Auto</span></label>
            ${COLORI.map((c) => `<label class="swatch" style="--c:${c}"><input type="radio" name="accento" value="${c}" ${scelto === c ? 'checked' : ''}><span></span></label>`).join('')}
          </div>
        </div>
        ${isNew ? '' : '<button class="btn-danger" type="button" id="tripDelete">Elimina questo viaggio</button>'}
      </form>`,
    onMount(el) {
      const form = el.querySelector('#tripForm');
      const dietro = editorDietro(el.querySelector('#coverDietro'), () => form.citta.value.trim());
      const pk = picker(el.querySelector('#coverPicker'), [t.copertina], { multiple: false, alCambio: ([it]) => dietro.foto(it) });
      form.citta.addEventListener('change', () => dietro.nome());
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const d = valori(form);
        if (!d.citta) { form.citta.focus(); return; }
        if (d.dal && d.al && d.al < d.dal) [d.dal, d.al] = [d.al, d.dal];
        if (d.dal && !d.al) d.al = d.dal;
        const id = t.id || store.newId();
        const b = busy(form, 'Salvo…');
        try {
          let copertina = pk.items[0]?.f || null;
          const file = pk.nuovi()[0];
          if (file) copertina = await caricaFoto(file, `viaggi/${id}`, (x) => b.set(`Carico la copertina · ${percent(x)}`));
          if (copertina) {
            const prima = copertina.dietro || null;
            // se il ritaglio non parte la copertina si salva lo stesso, con il nome in basso
            const ora = await dietro.salva(`viaggi/${id}`, b.set).catch((ex) => { console.warn(ex); toast('Il nome resta in basso: il ritaglio non si è caricato'); return null; });
            if (ora !== undefined) copertina = { ...copertina, dietro: ora };
            if (prima && prima.path !== ora?.path) store.deleteFile(prima.path);
          }
          pk.rimossi().forEach(eliminaFoto);
          const manuale = !!d.accento && d.accento !== 'auto';
          const dati = {
            citta: d.citta, paese: d.paese || '', dal: d.dal || '', al: d.al || '', sottotitolo: d.sottotitolo || '',
            copertina, accentoManuale: manuale,
            accento: manuale ? d.accento : copertina?.colore || t.accento || COLORI[0],
          };
          if (isNew) {
            store.add('viaggi', { ...dati, giorni: [] }, id);
            closeSheet();
            go(`#/viaggi/${id}`);
          } else {
            store.update('viaggi', id, dati);
            closeSheet();
          }
        } catch (ex) {
          console.error(ex);
          toast('La copertina non si è caricata, riprova');
          b.done();
        }
      });
      el.querySelector('#tripDelete')?.addEventListener('click', () => {
        if (!confirm(`Eliminare "${t.citta}" con tutti i suoi ricordi e le sue foto? Non si può annullare.`)) return;
        eliminaViaggio(t);
        closeSheet();
        replace('#/viaggi');
      });
    },
  });
}

function eliminaViaggio(v) {
  const blocks = blocchiDi(v.id);
  const roll = rullinoDi(v.id);
  eliminaFoto(v.copertina);
  blocks.forEach((b) => (b.foto || []).forEach(eliminaFoto));
  roll.forEach((r) => eliminaFoto(r.foto));
  store.batch([
    ...blocks.map((b) => ({ op: 'delete', col: 'blocchi', id: b.id })),
    ...roll.map((r) => ({ op: 'delete', col: 'rullino', id: r.id })),
    { op: 'delete', col: 'viaggi', id: v.id },
  ]);
}

function nuovaGiornataDati(v) {
  const ultima = giorniDi(v).filter((d) => d.data).pop();
  const data = ultima ? piuGiorni(ultima.data, 1) : v.dal || '';
  return { id: store.newId(), titolo: '', data: v.al && data > v.al ? v.al : data };
}

function openDayEditor(v, d = null) {
  const g = d || nuovaGiornataDati(v);
  openSheet({
    title: d ? 'Giornata' : 'Nuova giornata',
    form: { id: 'dayForm', label: d ? 'Salva' : 'Aggiungi' },
    body: `
      <form class="form" id="dayForm">
        ${field('Titolo (facoltativo)', inp('titolo', g.titolo, 'placeholder="Arrivo ad Alfama"'))}
        ${field('Data', inp('data', g.data, 'type="date"'))}
      </form>`,
    onMount(el) {
      const form = el.querySelector('#dayForm');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const { titolo, data } = valori(form);
        const giorni = [...(v.giorni || [])];
        const i = giorni.findIndex((x) => x.id === g.id);
        const nuovo = { id: g.id, titolo: titolo || '', data: data || '' };
        if (i >= 0) giorni[i] = nuovo; else giorni.push(nuovo);
        store.update('viaggi', v.id, { giorni });
        closeSheet();
        if (!d) scrollToId(`day-${g.id}`);
      });
    },
  });
}

function eliminaGiornata(v, id) {
  const blocks = blocchiDi(v.id).filter((b) => b.giorno === id);
  if (!confirm(blocks.length ? 'Eliminare la giornata? I suoi ricordi restano nel viaggio, all’inizio.' : 'Eliminare la giornata?')) return;
  store.batch([
    ...blocks.map((b) => ({ op: 'update', col: 'blocchi', id: b.id, data: { giorno: null } })),
    { op: 'update', col: 'viaggi', id: v.id, data: { giorni: (v.giorni || []).filter((d) => d.id !== id) } },
  ]);
}

function scrollToId(id) {
  setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350);
}

/* ───────── aggiungere ricordi a un viaggio ───────── */
function openAddChooser(v, day) {
  const opts = ['foto', 'testo', 'luogo', 'frase', 'biglietto', 'link', 'rullino', 'giornata', 'nota'];
  const nomi = { foto: 'Foto', testo: 'Testo', luogo: 'Luogo', frase: 'Frase', biglietto: 'Biglietto', link: 'Link', rullino: 'Rullino', giornata: 'Giornata', nota: 'Canzone' };
  openSheet({
    title: 'Aggiungi un ricordo',
    sub: 'Scegli solo quello che ti serve.',
    body: `<div class="sheet-grid tre">${opts.map((t) => `<button type="button" data-pick="${t}">${ico[t]}<span>${nomi[t]}</span></button>`).join('')}</div>`,
    onMount(el) {
      el.querySelector('.sheet-grid').addEventListener('click', (e) => {
        const b = e.target.closest('[data-pick]');
        if (!b) return;
        const t = b.dataset.pick;
        if (t === 'rullino') { const p = pickFiles(true); closeSheet(); p.then((files) => caricaRullino(v, files)); return; }
        if (t === 'giornata') { openDayEditor(v); return; }
        if (t === 'nota') { openCanzone(v); return; }
        openBlockEditor(v, t, { day, autoPick: t === 'foto' });
      });
    },
  });
}

function scelteDestinazione(v, corrente) {
  const opts = [{ id: '', label: 'All’inizio' }, ...giorniDi(v).map((d, i) => ({ id: d.id, label: `Giorno ${numeroGiorno(v, d, i)}${d.titolo ? ` · ${d.titolo}` : ''}` }))];
  return `
    <div class="field"><span>Dove metterlo</span>
      <div class="chips">
        ${opts.map((o) => `<label class="chip"><input type="radio" name="giorno" value="${esc(o.id)}" ${o.id === (corrente || '') ? 'checked' : ''}><span>${esc(o.label)}</span></label>`).join('')}
        <label class="chip"><input type="radio" name="giorno" value="__nuova"><span>+ Nuova giornata</span></label>
      </div>
    </div>`;
}

function openBlockEditor(v, tipo, { block = null, day, autoPick = false } = {}) {
  const b = block || {};
  const days = giorniDi(v);
  const corrente = block ? (days.some((d) => d.id === b.giorno) ? b.giorno : '') : day ?? (days.length ? days[days.length - 1].id : '');
  let campi = '';
  switch (tipo) {
    case 'testo':
      campi = field('Testo', area('testo', b.testo, 'rows="7" required placeholder="Cosa è successo, cosa avete provato…"'));
      break;
    case 'foto':
      campi = `<div class="field"><span>Foto · una, due o tante</span><div class="picker" id="blkPicker"></div></div>`
        + field('Didascalia (facoltativa)', inp('didascalia', b.didascalia, 'placeholder="Il tramonto dal muretto"'));
      break;
    case 'luogo':
      campi = field('Nome del posto', inp('nome', b.nome, 'required placeholder="Pastéis de Belém"'))
        + field('Due parole (facoltative)', inp('nota', b.nota, 'placeholder="Sei pastéis in due"'))
        + `<button type="button" class="btn-link left" id="geoBtn">${ico.pin} ${b.lat != null && b.lat !== '' ? 'Posizione salvata · aggiorna' : 'Usa la mia posizione di adesso'}</button>`
        + `<input type="hidden" name="lat" value="${esc(b.lat ?? '')}"><input type="hidden" name="lng" value="${esc(b.lng ?? '')}">`;
      break;
    case 'frase':
      campi = field('La frase', area('testo', b.testo, 'rows="3" required placeholder="Qui ci torniamo. Promesso."'))
        + field('Chi l’ha detta, e quando (facoltativo)', inp('autore', b.autore, 'placeholder="lei, al primo tramonto"'));
      break;
    case 'biglietto':
      campi = field('Cosa', inp('titolo', b.titolo, 'required placeholder="Tram 28, un museo, un concerto…"'))
        + field('Dettagli (facoltativi)', inp('dettaglio', b.dettaglio, 'placeholder="Martim Moniz → Prazeres"'))
        + field('Prezzo o posto (facoltativo)', inp('prezzo', b.prezzo, 'placeholder="3,10 €"'));
      break;
    case 'link':
      campi = field('Indirizzo', inp('url', b.url, 'type="url" inputmode="url" autocapitalize="off" required placeholder="https://…"'))
        + field('Titolo (facoltativo)', inp('titolo', b.titolo, 'placeholder="Il ristorante della seconda sera"'));
      break;
    default:
      return;
  }
  openSheet({
    title: block ? TIPI[tipo].nome : TIPI[tipo].nuovo,
    form: { id: 'blkForm', label: block ? 'Salva' : 'Aggiungi' },
    body: `<form class="form" id="blkForm" novalidate>${campi}${scelteDestinazione(v, corrente)}</form>`,
    onMount(el) {
      const form = el.querySelector('#blkForm');
      const pk = tipo === 'foto' ? picker(el.querySelector('#blkPicker'), b.foto || []) : null;
      if (autoPick) pk?.open();
      el.querySelector('#geoBtn')?.addEventListener('click', (e) => {
        const btn = e.currentTarget;
        if (!navigator.geolocation) { toast('Posizione non disponibile'); return; }
        btn.textContent = 'Cerco la posizione…';
        navigator.geolocation.getCurrentPosition((p) => {
          form.lat.value = p.coords.latitude.toFixed(5);
          form.lng.value = p.coords.longitude.toFixed(5);
          btn.innerHTML = `${ico.pin} Posizione salvata`;
        }, () => { btn.innerHTML = `${ico.pin} Posizione non disponibile`; }, { enableHighAccuracy: true, timeout: 10000 });
      });
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const d = valori(form);
        const richiesto = form.querySelector('[required]');
        if (richiesto && !richiesto.value.trim()) { richiesto.focus(); return; }
        if (pk && !pk.items.length) { toast('Scegli almeno una foto'); return; }

        let giorno = d.giorno || null;
        let giorni = null;
        if (giorno === '__nuova') {
          const g = nuovaGiornataDati(v);
          giorni = [...(v.giorni || []), g];
          giorno = g.id;
        }

        const dati = {};
        if (tipo === 'testo') dati.testo = d.testo;
        if (tipo === 'luogo') Object.assign(dati, { nome: d.nome, nota: d.nota || '', lat: d.lat ? Number(d.lat) : null, lng: d.lng ? Number(d.lng) : null });
        if (tipo === 'frase') Object.assign(dati, { testo: d.testo, autore: d.autore || '' });
        if (tipo === 'biglietto') Object.assign(dati, { titolo: d.titolo, dettaglio: d.dettaglio || '', prezzo: d.prezzo || '' });
        if (tipo === 'link') Object.assign(dati, { url: safeUrl(d.url), titolo: d.titolo || '' });

        if (pk) {
          const b2 = busy(form, 'Preparo le foto…');
          try {
            dati.foto = await risolviFoto(pk, `viaggi/${v.id}`, (x, i, n) => b2.set(n > 1 ? `Carico ${i} di ${n} · ${percent(x)}` : `Carico · ${percent(x)}`));
            dati.didascalia = d.didascalia || '';
            pk.rimossi().forEach(eliminaFoto);
          } catch (ex) {
            console.error(ex);
            toast(ex.message?.includes('aprire') ? ex.message : 'Le foto non si sono caricate, riprova');
            b2.done();
            return;
          }
        }

        if (giorni) store.update('viaggi', v.id, { giorni });
        if (block) {
          const cambiaGiorno = (block.giorno || null) !== giorno;
          store.update('blocchi', block.id, { ...dati, giorno, ...(cambiaGiorno ? { ordine: prossimoOrdine(v.id) } : {}) });
        } else {
          store.add('blocchi', { viaggio: v.id, tipo, giorno, ordine: prossimoOrdine(v.id), ...dati });
        }
        closeSheet();
        if (!block && giorno) scrollToId(`day-${giorno}`);
      });
    },
  });
}

function muoviBlocco(id, dir) {
  const b = state.blocchi.find((x) => x.id === id);
  const v = b && trovaViaggio(b.viaggio);
  if (!v) return;
  const dayIds = new Set((v.giorni || []).map((d) => d.id));
  const gruppo = (x) => (dayIds.has(x.giorno) ? x.giorno : '');
  const fratelli = blocchiDi(v.id).filter((x) => gruppo(x) === gruppo(b));
  const i = fratelli.findIndex((x) => x.id === id);
  const j = i + dir;
  if (j < 0 || j >= fratelli.length) return;
  const ordini = fratelli.map((x) => x.ordine ?? 0).sort((p, q) => p - q);
  [fratelli[i], fratelli[j]] = [fratelli[j], fratelli[i]];
  // se due blocchi hanno lo stesso numero d'ordine li rinumera
  const unici = new Set(ordini).size === ordini.length;
  store.batch(fratelli.map((x, k) => ({ op: 'update', col: 'blocchi', id: x.id, data: { ordine: unici ? ordini[k] : ordini[0] + k } })));
}

async function caricaRullino(v, files) {
  if (!files?.length) return;
  let ok = 0;
  for (let i = 0; i < files.length; i++) {
    try {
      const foto = await caricaFoto(files[i], `rullino/${v.id}`, (x) => toast(`Rullino · ${i + 1} di ${files.length} · ${percent(x)}`, { sticky: true }));
      store.add('rullino', { viaggio: v.id, foto });
      ok++;
    } catch (ex) {
      console.error(ex);
    }
  }
  toast(ok === files.length ? (ok === 1 ? 'Foto aggiunta al rullino' : `${ok} foto aggiunte al rullino`) : `${ok} di ${files.length} foto caricate`);
}

/* ───────── Storia: editor ───────── */
function openStoriaEditor(s = null) {
  const t = s || {};
  openSheet({
    title: s ? 'Momento' : 'Nuovo momento',
    form: { id: 'storiaForm', label: s ? 'Salva' : 'Aggiungi' },
    body: `
      <form class="form" id="storiaForm" novalidate>
        ${field('Titolo', inp('titolo', t.titolo, 'required placeholder="Il primo appuntamento"'))}
        ${field('Quando', inp('data', t.data || iso(new Date()), 'type="date"'))}
        <label class="check-row"><input type="checkbox" name="soloMese" ${t.soloMese ? 'checked' : ''}><span>Non ricordo il giorno preciso</span></label>
        ${field('Il racconto (facoltativo)', area('testo', t.testo, 'rows="5" placeholder="Com’è andata…"'))}
        <div class="field"><span>Una foto (facoltativa)</span><div class="picker" id="storiaPicker"></div></div>
      </form>`,
    onMount(el) {
      const form = el.querySelector('#storiaForm');
      const pk = picker(el.querySelector('#storiaPicker'), [t.foto], { multiple: false });
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const d = valori(form);
        if (!d.titolo) { form.titolo.focus(); return; }
        const b = busy(form, 'Salvo…');
        try {
          let foto = pk.items[0]?.f || null;
          const file = pk.nuovi()[0];
          if (file) foto = await caricaFoto(file, 'storia', (x) => b.set(`Carico la foto · ${percent(x)}`));
          pk.rimossi().forEach(eliminaFoto);
          const dati = { titolo: d.titolo, data: d.data || iso(new Date()), soloMese: !!d.soloMese, testo: d.testo || '', foto };
          if (s) store.update('storia', s.id, dati); else store.add('storia', dati);
          closeSheet();
        } catch (ex) {
          console.error(ex);
          toast('La foto non si è caricata, riprova');
          b.done();
        }
      });
    },
  });
}

/* ───────── Insieme: editor ───────── */
function openVoceEditor({ voce = null, lista = '' } = {}) {
  const liste = listeAttuali();
  if (!liste.length) { openListaEditor(); return; }
  const corrente = voce?.lista || lista || liste[0].id; // senza lista si arriva dal + in alto: si sceglie qui
  openSheet({
    title: voce ? 'Modifica' : (lista && liste.find((l) => l.id === lista)?.titolo) || 'Nuova idea',
    form: { id: 'voceForm', label: voce ? 'Salva' : 'Aggiungi' },
    body: `
      <form class="form" id="voceForm" novalidate>
        ${field('Cosa', inp('testo', voce?.testo, 'required placeholder="Vedere l’aurora in Norvegia" autocomplete="off"'))}
        <div class="field"><span>In quale lista</span><div class="chips">
          ${liste.map((l) => `<label class="chip"><input type="radio" name="lista" value="${esc(l.id)}" ${l.id === corrente ? 'checked' : ''}><span>${esc(l.titolo)}</span></label>`).join('')}
          ${voce || lista ? '' : '<button type="button" class="chip-sugg" id="altraLista">+ Nuova lista</button>'}
        </div></div>
      </form>`,
    onMount(el) {
      const form = el.querySelector('#voceForm');
      el.querySelector('#altraLista')?.addEventListener('click', () => openListaEditor(null, form.testo.value.trim()));
      form.testo.focus({ preventScroll: true });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const d = valori(form);
        if (!d.testo) { form.testo.focus({ preventScroll: true }); return; }
        if (voce) store.update('voci', voce.id, { testo: d.testo, lista: d.lista });
        else store.add('voci', { testo: d.testo, lista: d.lista, fatto: false });
        closeSheet();
        if (!voce && !lista) toast(`Aggiunto in «${liste.find((l) => l.id === d.lista)?.titolo || 'Insieme'}»`);
      });
    },
  });
}

/* ───────── Insieme: le liste ───────── */
// prima: una cosa già scritta, da mettere subito nella lista nuova
function openListaEditor(lista = null, prima = '') {
  const scelto = lista?.colore || COLORI_LISTE[listeAttuali().length % COLORI_LISTE.length];
  openSheet({
    title: lista ? 'Lista' : 'Nuova lista',
    sub: prima ? `Ci mettiamo subito «${prima}»` : '',
    form: { id: 'listaForm', label: lista ? 'Salva' : 'Crea' },
    body: `
      <form class="form" id="listaForm" novalidate>
        ${field('Nome', inp('titolo', lista?.titolo, 'required placeholder="Film da vedere" autocomplete="off" autocapitalize="sentences"'))}
        ${lista ? '' : `<div class="field"><span>Qualche idea</span><div class="chips">
          ${SUGGERIMENTI_LISTE.map((t) => `<button type="button" class="chip-sugg" data-sugg="${esc(t)}">${esc(t)}</button>`).join('')}
        </div></div>`}
        <div class="field"><span>Colore</span>
          <div class="swatches">
            ${COLORI_LISTE.map((c) => `<label class="swatch tint-${c}" style="--c:var(--tint)"><input type="radio" name="colore" value="${c}" ${c === scelto ? 'checked' : ''}><span></span></label>`).join('')}
          </div>
        </div>
      </form>`,
    onMount(el) {
      const form = el.querySelector('#listaForm');
      el.querySelectorAll('[data-sugg]').forEach((b) => b.addEventListener('click', () => {
        form.titolo.value = b.dataset.sugg;
      }));
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const d = valori(form);
        if (!d.titolo) { form.titolo.focus(); return; }
        const dati = { titolo: d.titolo, colore: d.colore || scelto };
        const semi = semiListe();
        if (lista) {
          store.batch([...semi, { op: 'set', col: 'liste', id: lista.id, data: dati, merge: true }]);
        } else {
          const ordine = Math.max(-1, ...listeAttuali().map((l) => l.ordine ?? 0)) + 1;
          const id = store.newId();
          store.batch([...semi, { op: 'set', col: 'liste', id, data: { ...dati, ordine, creato: store.stamp(), autore: store.uid() } }]);
          if (prima) store.add('voci', { testo: prima, lista: id, fatto: false });
          toast(`Lista «${d.titolo}» creata`);
        }
        closeSheet();
      });
    },
  });
}

function eliminaLista(id) {
  const lista = listeAttuali().find((l) => l.id === id);
  if (!lista) return;
  const voci = vociDi(id);
  const msg = voci.length ? `Eliminare la lista "${lista.titolo}" e le sue ${voci.length} voci?` : `Eliminare la lista "${lista.titolo}"?`;
  if (!confirm(msg)) return;
  store.batch([
    ...semiListe(),
    ...voci.map((v) => ({ op: 'delete', col: 'voci', id: v.id })),
    { op: 'delete', col: 'liste', id },
  ]);
}

/* ───────── impostazioni e aggiunta rapida ───────── */
function openSettings() {
  const u = store.uid();
  openSheet({
    title: 'Impostazioni',
    form: { id: 'setForm', label: 'Salva' },
    sub: state.user?.email || '',
    body: `
      <form class="form" id="setForm">
        ${field('Il tuo nome', inp('nome', nomeDi(u), 'placeholder="Come ti chiami?" autocapitalize="words"'))}
        ${field('Insieme dal', inp('inizio', state.coppia?.inizio, 'type="date"'))}
      </form>
      <div class="backup-box">
        <p class="backup-title">Copia di sicurezza</p>
        <p class="backup-text">Scarica un file con tutti i testi e tutte le foto, che si apre anche senza internet. ${state.membri?.[u]?.ultimaCopia ? `Ultima copia: ${esc(fmt(state.membri[u].ultimaCopia, LUNGA))}.` : 'Non ne hai ancora fatta una.'}</p>
        <button class="btn-secondary" type="button" data-action="backup">${ico.download} Scarica una copia di tutto</button>
      </div>
      ${state.mode === 'firebase' ? '<button class="btn-danger" type="button" data-action="logout">Esci</button>' : ''}`,
    onMount(el) {
      const form = el.querySelector('#setForm');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const d = valori(form);
        store.set('config', 'membri', { [u]: { nome: d.nome || '' } });
        store.set('config', 'coppia', { inizio: d.inizio || '' });
        closeSheet();
      });
    },
  });
}

async function openBackup() {
  openSheet({
    title: 'Copia di sicurezza',
    sub: 'Tutti i testi e tutte le foto in un file da tenere dove vuoi.',
    body: `
      <div class="backup">
        <div class="progress"><i></i></div>
        <p class="backup-msg" role="status">Preparo la copia…</p>
        <button class="btn-primary" id="saveCopy" type="button" hidden>Salva la copia</button>
      </div>`,
  });
  const box = sheet.querySelector('.backup');
  const bar = box.querySelector('.progress i');
  const msg = box.querySelector('.backup-msg');
  const btn = box.querySelector('#saveCopy');
  try {
    const lettere = await Promise.all(state.lettere.map(async (l) => {
      if (!leggibile(l)) return { ...l, testo: null };
      try { return { ...l, testo: (await store.get('lettere_testi', l.id))?.testo ?? '' }; } catch { return { ...l, testo: null }; }
    }));
    const res = await creaCopia({ ...state, lettere }, (fatte, tot, testo) => {
      bar.style.width = `${tot ? Math.max(4, (fatte / tot) * 100) : 4}%`;
      msg.textContent = testo;
    });
    if (!box.isConnected) return; // il foglio è stato chiuso nel frattempo
    const mb = res.blob.size / 1048576;
    const peso = mb >= 10 ? `${Math.round(mb)} MB` : `${mb.toFixed(1).replace('.', ',')} MB`;
    bar.style.width = '100%';
    msg.textContent = `Pronta: ${res.foto} foto, ${peso}.${res.mancanti ? ` ${res.mancanti} foto non sono arrivate: riprova più tardi.` : ''} Su iPhone scegli “Salva su File”.`;
    btn.textContent = `Salva la copia · ${peso}`;
    btn.hidden = false;
    btn.addEventListener('click', async () => {
      const esito = await salvaFile(res.blob, res.nome);
      if (esito === 'annullato') return;
      store.set('config', 'membri', { [store.uid()]: { ultimaCopia: iso(new Date()) } });
      closeSheet();
      toast('Copia salvata');
    });
  } catch (e) {
    console.error(e);
    if (box.isConnected) msg.textContent = 'Non sono riuscito a creare la copia. Controlla la connessione e riprova.';
  }
}

function openQuickAdd() {
  const ultimo = viaggiOrdinati()[0];
  const voci = [
    ...(ultimo ? [['quick-trip-memory', ico.viaggio, `Un ricordo in ${ultimo.citta}`]] : []),
    ['trip-new', ico.giornata, 'Un nuovo viaggio'],
    ['storia-new', ico.storia, 'Un momento della nostra storia'],
    ['voce-new', ico.insieme, 'Un’idea da fare insieme'],
    ['lettera-new', ico.busta, 'Una lettera da aprire più avanti'],
  ];
  openSheet({
    title: 'Aggiungi un ricordo',
    body: `<div class="menu">${voci.map(([a, i, t]) => `<button type="button" class="menu-item" data-action="${a}">${i}<span>${esc(t)}</span></button>`).join('')}</div>`,
  });
}

/* ───────── foto a schermo intero ───────── */
let lbList = [];
let lbIdx = 0;
function openLightbox(list, i) {
  lbList = list;
  lbIdx = i;
  lb.hidden = false;
  showLb();
  lb.getBoundingClientRect();
  lb.classList.add('open');
  document.body.classList.add('no-scroll');
  themeMeta.content = '#000000';
  document.documentElement.style.backgroundColor = '#000';
}
function showLb() {
  lbImg.src = lbList[lbIdx];
  lbCount.textContent = lbList.length > 1 ? `${lbIdx + 1} / ${lbList.length}` : '';
  [lbIdx - 1, lbIdx + 1].forEach((k) => { if (lbList[k]) new Image().src = lbList[k]; });
}
function stepLb(d) {
  const k = lbIdx + d;
  if (k < 0 || k >= lbList.length) return;
  lbIdx = k;
  lbImg.animate([{ opacity: 0.2, transform: `translateX(${d * 30}px)` }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'ease-out' });
  showLb();
}
function closeLightbox() {
  if (lb.hidden) return;
  lb.classList.remove('open');
  document.body.classList.remove('no-scroll');
  themeMeta.content = getComputedStyle(document.body).getPropertyValue('--bg').trim();
  document.documentElement.style.backgroundColor = themeMeta.content;
  setTimeout(() => { if (!lb.classList.contains('open')) { lb.hidden = true; lbImg.removeAttribute('src'); } }, 250);
}
let lbTouch = null;
lb.addEventListener('touchstart', (e) => { lbTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY }; delete lb.dataset.swiped; }, { passive: true });
const segnaSwipe = () => { lb.dataset.swiped = '1'; setTimeout(() => delete lb.dataset.swiped, 400); };
lb.addEventListener('touchend', (e) => {
  if (!lbTouch) return;
  const dx = e.changedTouches[0].clientX - lbTouch.x;
  const dy = e.changedTouches[0].clientY - lbTouch.y;
  lbTouch = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { stepLb(dx < 0 ? 1 : -1); segnaSwipe(); return; }
  if (dy > 90) { closeLightbox(); segnaSwipe(); return; }
  // tocco breve: lo gestiamo qui, senza aspettare il "click" (su iPhone a volte non arriva)
  if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
    e.preventDefault();
    segnaSwipe();
    if (e.target.closest('.lb-prev')) stepLb(-1);
    else if (e.target.closest('.lb-next')) stepLb(1);
    else closeLightbox();
  }
});
lb.addEventListener('click', (e) => {
  if (e.target.closest('.lb-close')) { closeLightbox(); return; } // la X chiude sempre
  if (lb.dataset.swiped) { delete lb.dataset.swiped; return; }
  if (e.target.closest('.lb-prev')) { stepLb(-1); return; }
  if (e.target.closest('.lb-next')) { stepLb(1); return; }
  closeLightbox();
});
addEventListener('keydown', (e) => {
  if (!lb.hidden) {
    if (e.key === 'ArrowRight') stepLb(1);
    if (e.key === 'ArrowLeft') stepLb(-1);
    if (e.key === 'Escape') closeLightbox();
    return;
  }
  if (e.key === 'Escape') { closeSheet(); chiudiTendina(); }
});

/* ───────── la tendina ─────────
   In Home si tira giù la pagina (o si tocca la linguetta in alto) e scende un telo con una vostra foto, ogni volta diversa:
   una foto non torna finché non sono passate tutte le altre. */
const tendina = document.getElementById('tendina');
const tdPanno = tendina.querySelector('.td-panno');
const tdImg = tdPanno.querySelector('img');
const tdTesto = tdPanno.querySelector('.td-testo');
const tdFondo = tendina.querySelector('.td-fondo');
const tdChiave = (x) => x.foto.path || x.foto.url;
let tdFoto = null, tdH = 0, tdY = 0, tdAperta = false, tdGesto = null, tdTimer;

// Pesca dalla scorta messa da parte apposta (config/coppia.tendina) e dalle foto dentro i viaggi. Quelle che nell'app
// si vedono già per conto loro (copertine, Storia, il ricordo di oggi) entrano solo se le altre sono troppo poche.
function fotoTendina() {
  const tutte = [...(state.coppia?.tendina || []).map((f) => ({ foto: f, data: f.data ? quando(f.data) : '', testo: f.testo || '' })), ...fotoRicordi()];
  state.rullino.forEach((r) => {
    const v = trovaViaggio(r.viaggio);
    if (v && r.foto) tutte.push({ foto: r.foto, data: quando(v.dal), testo: v.citta, href: `#/viaggi/${v.id}` });
  });
  const viste = new Set();
  const uniche = tutte.filter((x) => x.foto?.url && !viste.has(tdChiave(x)) && viste.add(tdChiave(x)));
  const altrove = new Set([...state.viaggi.map((v) => v.copertina), ...state.storia.map((s) => s.foto), ricordoDelGiorno()?.foto]
    .filter((f) => f?.url).map((foto) => tdChiave({ foto })));
  const libere = uniche.filter((x) => !altrove.has(tdChiave(x)));
  return libere.length > 2 ? libere : uniche;
}
// sceglie la prossima e comincia a scaricarla, così è già pronta quando si tira
function preparaTendina() {
  if (!tendina.hidden) return;
  const tutte = fotoTendina();
  if (tdFoto && tutte.some((x) => tdChiave(x) === tdChiave(tdFoto))) return;
  tdFoto = null;
  if (!tutte.length) return;
  let viste = [];
  try { viste = JSON.parse(ls('tendina-viste')) || []; } catch {}
  let nuove = tutte.filter((x) => !viste.includes(tdChiave(x)));
  if (!nuove.length) { // finite: si ricomincia, ma non dall'ultima vista
    const ultima = viste[viste.length - 1];
    ls('tendina-viste', '[]');
    nuove = tutte.length > 1 ? tutte.filter((x) => tdChiave(x) !== ultima) : tutte;
  }
  tdFoto = nuove.find((x) => x.foto.prima) || nuove[Math.floor(Math.random() * nuove.length)];
  tdImg.src = tdFoto.foto.url;
  tdImg.parentElement.style.backgroundImage = tdFoto.foto.thumb ? `url("${tdFoto.foto.thumb}")` : '';
  tdTesto.innerHTML = `<b>${esc(tdFoto.testo || '')}</b>${tdFoto.data ? `<small>${esc(tdFoto.data)}</small>` : ''}`;
  if (tdFoto.href) tdTesto.setAttribute('href', tdFoto.href); else tdTesto.removeAttribute('href');
}
function posizionaTendina(y) {
  tdY = y;
  tdPanno.style.transform = `translate3d(0, ${y - tdH - 2}px, 0)`;
  tdImg.parentElement.style.transform = `translate3d(0, ${(tdH - y) * 0.45}px, 0)`; // la foto scende più piano del telo
  tdFondo.style.opacity = tdH ? y / tdH : 0;
}
function mostraTendina() {
  clearTimeout(tdTimer);
  const { w, h } = tdFoto.foto;
  const largo = Math.min(innerWidth, 720);
  const spazio = tabbar.getBoundingClientRect().top - 12; // la barra in basso resta sempre visibile
  tdH = Math.round(Math.min(spazio, Math.max(innerHeight * 0.56, w && h ? (largo * h) / w : spazio)));
  tdPanno.style.height = `${tdH}px`;
  tendina.hidden = false;
  tendina.classList.remove('scorre');
  posizionaTendina(0);
  tdPanno.getBoundingClientRect();
}
function apriTendina() {
  if (!tdFoto) return;
  if (tendina.hidden) mostraTendina();
  tendina.classList.add('scorre');
  posizionaTendina(tdH);
  if (tdAperta) return;
  tdAperta = true;
  ls('tendina-usata', '1');
  app.querySelector('.linguetta')?.classList.remove('invito');
  let viste = [];
  try { viste = JSON.parse(ls('tendina-viste')) || []; } catch {}
  ls('tendina-viste', JSON.stringify([...viste, tdChiave(tdFoto)].slice(-2000)));
}
function chiudiTendina() {
  if (tendina.hidden) return;
  const vista = tdAperta;
  tdAperta = false;
  tendina.classList.add('scorre');
  posizionaTendina(0);
  clearTimeout(tdTimer);
  tdTimer = setTimeout(() => {
    tendina.hidden = true;
    if (vista) { tdFoto = null; preparaTendina(); }
  }, 480);
}
tdFondo.addEventListener('click', chiudiTendina);
tdPanno.querySelector('.td-lembo').addEventListener('click', chiudiTendina);
// toccando il titolo si va a quel viaggio: il telo sparisce insieme alla Home, nel cambio di pagina
function togliTendina() {
  if (tendina.hidden) return;
  clearTimeout(tdTimer);
  tendina.hidden = true;
  if (tdAperta) tdFoto = null;
  tdAperta = false;
  tdGesto = null;
}

document.addEventListener('touchstart', (e) => {
  tdGesto = null;
  if (e.touches.length !== 1 || !sheet.hidden || !lb.hidden) return;
  if (document.body.dataset.giro && document.body.dataset.giro !== 'tendina') return; // durante il giro solo quando tocca a lei
  const pronta = document.body.dataset.view === 'home' && tdFoto && tendina.hidden && scrollY <= 0;
  if (!tdAperta && !pronta) return;
  const t = e.touches[0];
  tdGesto = { x: t.clientX, y: t.clientY, da: tdAperta ? tdH : 0, ultimo: t.clientY, quando: e.timeStamp, v: 0, deciso: false };
}, { passive: true });
document.addEventListener('touchmove', (e) => {
  const g = tdGesto;
  if (!g) return;
  const t = e.touches[0];
  const dy = t.clientY - g.y;
  if (!g.deciso) {
    // verso l'alto o di lato è uno scorrimento normale: non si tocca
    if (!tdAperta && (dy <= 0 || Math.abs(t.clientX - g.x) > dy || !e.cancelable)) { tdGesto = null; return; }
    if (tdAperta && Math.abs(dy) < 5) { e.preventDefault(); return; }
    g.deciso = true;
    if (!tdAperta) mostraTendina();
    tendina.classList.remove('scorre');
  }
  if (e.cancelable) e.preventDefault();
  const dt = e.timeStamp - g.quando;
  if (dt > 0) { g.v = (t.clientY - g.ultimo) / dt; g.ultimo = t.clientY; g.quando = e.timeStamp; }
  posizionaTendina(Math.max(0, Math.min(tdH, g.da + dy * (tdAperta ? 1 : 1.3))));
}, { passive: false });
['touchend', 'touchcancel'].forEach((tipo) => document.addEventListener(tipo, () => {
  const g = tdGesto;
  tdGesto = null;
  if (!g?.deciso) return;
  const resta = tdAperta ? tdY > tdH * 0.85 && g.v > -0.35 : tdY > 130 || g.v > 0.6;
  if (resta) apriTendina(); else chiudiTendina();
}, { passive: true }));

/* ───────── piccole gioie ───────── */
function coriandoli(origine) {
  if (reduceMotion || !origine) return;
  const r = origine.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const colori = ['#ef4f37', '#ffd36e', '#7c4dff', '#00a99a', '#ff8fb1', '#6fa8ef'];
  for (let i = 0; i < 18; i++) {
    const p = document.createElement('i');
    p.className = 'coriandolo';
    p.style.cssText = `left:${cx}px;top:${cy}px;background:${colori[i % colori.length]};${i % 3 === 0 ? 'border-radius:50%;width:7px;height:7px;' : ''}`;
    document.body.appendChild(p);
    const ang = Math.random() * Math.PI * 2;
    const dist = 36 + Math.random() * 64;
    p.animate([
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist - 24}px)) rotate(${Math.random() * 540}deg) scale(.5)`, opacity: 0 },
    ], { duration: 650 + Math.random() * 300, easing: 'cubic-bezier(.2, .8, .2, 1)' }).finished.then(() => p.remove());
  }
}

// quando si segna una cosa fatta: coriandoli a tutto schermo, con le vostre facce in mezzo (Impostazioni → Le vostre facce)
const facceVive = new Map(); // url → immagine già scaricata, così la festa parte subito
function preparaFacce() {
  (state.coppia?.facce || []).forEach((f) => {
    if (!f?.url || facceVive.has(f.url)) return;
    const img = new Image();
    img.src = f.url;
    facceVive.set(f.url, img);
  });
}
function festeggia(origine) {
  if (reduceMotion || !origine) return;
  const r = origine.getBoundingClientRect();
  const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
  const L = innerWidth, A = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  const tela = document.createElement('canvas');
  tela.className = 'festa-tela';
  tela.width = L * dpr;
  tela.height = A * dpr;
  document.body.appendChild(tela);
  const c = tela.getContext('2d');
  const tra = (a, b) => a + Math.random() * (b - a);
  const colori = ['#ef4f37', '#ffd36e', '#7c4dff', '#00a99a', '#ff8fb1', '#6fa8ef'];
  // la spinta arriva sempre a riempire lo schermo, da qualsiasi punto parta la spunta
  const su = Math.max(520, Math.min(1180, Math.sqrt(2 * 1050 * Math.max(180, y0 - A * 0.12))));
  const pezzi = Array.from({ length: 84 }, (_, i) => ({
    x: x0, y: y0, vx: tra(-0.5 * x0 - 40, (L - x0) * 1.15), vy: -tra(su * 0.45, su * 1.12), g: tra(900, 1200),
    w: tra(6, 10), h: tra(9, 14), tondo: i % 4 === 0, colore: colori[i % colori.length],
    a: tra(0, 6.3), va: tra(-7, 7), f: tra(0, 6.3), vf: tra(6, 13), quando: tra(0, 0.12),
  }));
  const vive = (state.coppia?.facce || []).map((f) => facceVive.get(f.url)).filter((img) => img?.naturalWidth);
  const quante = vive.length ? Math.max(6, vive.length) : 0;
  const posti = Array.from({ length: quante }, (_, i) => i).sort(() => Math.random() - 0.5);
  for (let i = 0; i < quante; i++) {
    const img = vive[i % vive.length];
    const w = tra(58, 78) * (img.naturalWidth > img.naturalHeight ? 1.15 : 1);
    // ognuna ha la sua fetta di schermo: non si coprono tra loro
    const arrivo = L * ((posti[i] + 0.5) / quante) + tra(-14, 14);
    pezzi.push({
      img, x: x0, y: y0, vx: (arrivo - x0) / 0.95, vy: -su * (0.78 + 0.34 * ((i * 0.618) % 1)), g: 1000,
      w, h: (w * img.naturalHeight) / img.naturalWidth, a: tra(-0.4, 0.4), va: tra(-1.6, 1.6), quando: 0.11 * i,
    });
  }
  let prima = 0, t = 0;
  const passo = (ora) => {
    const dt = prima ? Math.min(0.5, (ora - prima) / 1000) : 0; // su un telefono lento saltano fotogrammi, non rallentano
    prima = ora;
    t += dt;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, L, A);
    let restano = 0;
    for (const p of pezzi) {
      if (t < p.quando) { restano++; continue; }
      for (let resta = dt; resta > 0; resta -= 0.02) {
        const d = Math.min(0.02, resta);
        p.vy = Math.min(p.vy + p.g * d, p.img ? 520 : 430); // cadono piano, come carta
        p.vx *= 1 - 0.35 * d;
        p.x += p.vx * d;
        p.y += p.vy * d;
      }
      p.a += p.va * dt;
      if (p.y - p.h > A && p.vy > 0) continue;
      restano++;
      const nasce = Math.min(1, (t - p.quando) / 0.16); // crescono uscendo dalla spunta
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.a);
      if (p.img) {
        c.scale(nasce, nasce);
        c.drawImage(p.img, -p.w / 2, -p.h / 2, p.w, p.h);
      } else {
        p.f += p.vf * dt;
        c.scale(nasce, nasce * Math.cos(p.f));
        c.fillStyle = p.colore;
        if (p.tondo) { c.beginPath(); c.arc(0, 0, p.w / 2, 0, 6.3); c.fill(); } else c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      c.restore();
    }
    if (restano && t < 5) requestAnimationFrame(passo);
    else tela.remove();
  };
  requestAnimationFrame(passo);
  setTimeout(() => tela.remove(), 7000);
}

// una lista finita tutta: cielo scuro, fuochi d'artificio, un cuore di scintille e le vostre facce giganti dal basso.
// Ogni pezzo sa dov'è in ogni istante (posizione calcolata dall'orologio), quindi non rallenta mai. Un tocco la chiude.
function granFinale(lista, quante, origine) {
  document.querySelector('.finale')?.remove();
  const el = document.createElement('div');
  el.className = 'finale';
  el.setAttribute('role', 'status');
  el.innerHTML = `<div class="fi-velo"></div><canvas></canvas>
    <p class="fi-testo"><span>Lista completata</span><b>${esc(lista.titolo)}</b><small>Tutte e ${quante} fatte, insieme</small></p>`;
  document.body.appendChild(el);
  document.documentElement.classList.add('notte'); // scura anche la zona dell'orologio
  const nata = performance.now();
  const via = () => {
    if (el.classList.contains('via')) return;
    el.classList.add('via');
    document.documentElement.classList.remove('notte');
    setTimeout(() => el.remove(), 450);
  };
  el.addEventListener('click', () => { if (performance.now() - nata > 700) via(); });
  setTimeout(via, reduceMotion ? 3200 : 6500);
  if (reduceMotion) return;

  const L = innerWidth, A = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  const tela = el.querySelector('canvas');
  tela.width = L * dpr;
  tela.height = A * dpr;
  const c = tela.getContext('2d');
  const tra = (a, b) => a + Math.random() * (b - a);
  const colori = ['#ff5f45', '#ffd36e', '#a184ff', '#2fd8c5', '#ff8fb1', '#7db8ff'];
  const facce = (state.coppia?.facce || []).map((f) => facceVive.get(f.url)).filter((img) => img?.naturalWidth);
  const pezzi = [], razzi = [];
  // dove si trova un pezzo dopo t secondi: spinta iniziale, freno dell'aria (k) e peso (g)
  const dove = (p, t) => {
    const e = (1 - Math.exp(-p.k * t)) / p.k;
    return [p.x + p.vx * e, p.y + (p.g / p.k) * t + (p.vy - p.g / p.k) * e];
  };
  const carta = (t, x, y, vx, vy) => pezzi.push({
    tipo: 'carta', t, x, y, vx, vy, k: 1.3, g: 620, w: tra(6, 11), h: tra(9, 15), colore: colori[pezzi.length % 6], a: tra(0, 6), va: tra(-7, 7), vf: tra(6, 13),
  });
  let giro = 0;
  const faccia = (t, x, y, vx, vy, w) => {
    if (!facce.length) return;
    const img = facce[giro++ % facce.length];
    pezzi.push({ tipo: 'faccia', img, t, x, y, vx, vy, k: 1.2, g: 640, w, h: (w * img.naturalHeight) / img.naturalWidth, a: tra(-0.3, 0.3), va: tra(-1.3, 1.3) });
  };
  const razzo = (t, px, py, forma = 'palla') => {
    const x = L * px, y = A * py, n = forma === 'cuore' ? 120 : forma === 'anello' ? 44 : 58;
    const forza = Math.min(L, 460) * (forma === 'cuore' ? 1.15 : 0.95) * tra(0.92, 1.08);
    const i0 = Math.floor(tra(0, 6));
    razzi.push({ t, x, y, da: x + tra(-50, 50), colore: colori[i0], grande: forma === 'cuore' });
    for (let i = 0; i < n; i++) {
      const g = (i / n) * Math.PI * 2;
      let vx = Math.cos(g), vy = Math.sin(g), f = forma === 'palla' ? tra(0.35, 1) : 1;
      if (forma === 'cuore') { vx = Math.sin(g) ** 3; vy = -(13 * Math.cos(g) - 5 * Math.cos(2 * g) - 2 * Math.cos(3 * g) - Math.cos(4 * g)) / 16; f = i % 3 ? 1 : 0.72; }
      pezzi.push({
        tipo: 'scintilla', t, x, y, vx: vx * forza * f, vy: vy * forza * f, k: 2.5, g: forma === 'cuore' ? 60 : 150,
        vita: forma === 'cuore' ? tra(1.7, 2.2) : tra(1, 1.6), colore: forma === 'cuore' ? (i % 3 ? '#ff6f91' : '#ffd36e') : colori[(i0 + (i % 2) * 2) % 6],
      });
    }
    if (forma === 'palla') faccia(t, x, y, tra(-60, 60), -tra(120, 260), tra(78, 104));
  };
  const cannoni = (t) => [[-10, 1], [L + 10, -1]].forEach(([x, verso]) => {
    for (let i = 0; i < 34; i++) carta(t + tra(0, 0.16), x, A * 0.9, verso * tra(60, L * 1.25), -tra(A * 0.55, A * 1.5));
    for (let i = 0; i < 2; i++) faccia(t + 0.09 * i, x, A * 0.9, verso * tra(L * 0.35, L * 0.95), -tra(A * 0.9, A * 1.35), tra(58, 76));
  });

  // prima lo scoppio dalla spunta appena toccata, poi lo spettacolo
  const r = origine?.getBoundingClientRect();
  if (r) for (let i = 0; i < 46; i++) carta(tra(0, 0.08), r.left + r.width / 2, r.top + r.height / 2, tra(-0.6, 1) * L, -tra(200, 1000));
  [0.4, 1.8, 3.25, 4.4].forEach(cannoni);
  [[0.8, 0.24, 0.24], [1.15, 0.78, 0.17], [1.5, 0.5, 0.13, 'anello'], [1.95, 0.17, 0.33], [2.25, 0.84, 0.3, 'anello'], [2.6, 0.4, 0.18],
    [3.25, 0.5, 0.25, 'cuore'], [3.4, 0.1, 0.14], [3.5, 0.9, 0.14], [4, 0.28, 0.3, 'anello'], [4.3, 0.74, 0.2], [4.7, 0.2, 0.15], [4.95, 0.55, 0.22, 'cuore']].forEach((x) => razzo(...x));

  const quadro = (ora) => {
    if (!el.isConnected) return;
    const T = (ora - nata) / 1000;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, L, A);
    c.lineCap = 'round';
    c.globalCompositeOperation = 'lighter'; // le luci si sommano
    for (const z of razzi) {
      const s = T - z.t;
      if (s < 0 && s > -0.55) { // sale lasciando la scia
        const q = (v) => { const u = 1 - (1 - Math.max(0, Math.min(1, v))) ** 2; return [z.da + (z.x - z.da) * u, A + 10 + (z.y - A - 10) * u]; };
        const v = 1 + s / 0.55;
        c.strokeStyle = z.colore; c.lineWidth = 3;
        c.beginPath(); c.moveTo(...q(v - 0.16)); c.lineTo(...q(v)); c.stroke();
      } else if (s >= 0 && s < 0.32) { // lampo
        const raggio = (z.grande ? 260 : 130) * (0.5 + s * 2), g = c.createRadialGradient(z.x, z.y, 0, z.x, z.y, raggio);
        g.addColorStop(0, `rgba(255, 244, 214, ${0.75 * (1 - s / 0.32)})`);
        g.addColorStop(1, 'rgba(255, 200, 160, 0)');
        c.fillStyle = g;
        c.fillRect(z.x - raggio, z.y - raggio, raggio * 2, raggio * 2);
      }
    }
    for (const p of pezzi) {
      const s = T - p.t;
      if (p.tipo !== 'scintilla' || s < 0 || s > p.vita) continue;
      const q = s / p.vita;
      c.globalAlpha = 1 - q * q;
      c.strokeStyle = p.colore;
      c.lineWidth = 3.2 - 2.2 * q;
      c.beginPath(); c.moveTo(...dove(p, Math.max(0, s - 0.06))); c.lineTo(...dove(p, s)); c.stroke();
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    for (const p of pezzi) {
      const s = T - p.t;
      if (p.tipo === 'scintilla' || s < 0) continue;
      const [x, y] = dove(p, s);
      if (y - p.h > A && s > 0.5) continue;
      const nasce = Math.min(1, s / 0.2);
      c.save();
      c.translate(x, y);
      c.rotate(p.a + p.va * s);
      if (p.img) {
        const k = nasce * (1 + 0.25 * Math.sin(Math.min(1, s / 0.45) * Math.PI)); // sbuca un po' più grande e si assesta
        c.scale(k, k);
        c.drawImage(p.img, -p.w / 2, -p.h / 2, p.w, p.h);
      } else {
        c.scale(nasce, nasce * Math.cos(p.vf * s));
        c.fillStyle = p.colore;
        c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      c.restore();
    }
    // le due facce giganti: saltano su dagli angoli in basso, si godono i fuochi e tornano giù
    facce.slice(0, 2).forEach((img, i) => {
      const su = Math.max(0, Math.min(1, (T - 2.9 - i * 0.16) / 0.6)), giu = Math.max(0, Math.min(1, (T - 5.75 - i * 0.08) / 0.5));
      if (!su || giu === 1) return;
      const w = Math.min(L * 0.54, 260), h = (w * img.naturalHeight) / img.naturalWidth;
      const molla = 1 + 2.2 * (su - 1) ** 3 + 1.2 * (su - 1) ** 2;
      c.save();
      c.translate(i ? L - w * 0.45 : w * 0.45, A + h * 0.55 - h * 0.93 * (molla - giu * giu) - 9 * Math.abs(Math.sin((T - 2.9) * 5 + i)));
      c.rotate((i ? -1 : 1) * 0.13 + 0.06 * Math.sin(T * 6 + i * 2));
      c.drawImage(img, -w / 2, -h / 2, w, h);
      c.restore();
    });
    requestAnimationFrame(quadro);
  };
  requestAnimationFrame(quadro);
}

/* ───────── messaggi ───────── */
let toastTimer;
function toast(msg, { sticky = false } = {}) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  if (!sticky) toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

store.onError((e) => {
  console.error(e);
  toast(e?.code === 'permission-denied' ? 'Non hai il permesso di farlo' : 'Qualcosa non ha funzionato, riprova');
});

/* ───────── tocchi ───────── */
const rerender = () => { const y = scrollY; render(); scrollTo(0, y); };
const azioni = {
  'toggle-edit': () => { ui.edit = !ui.edit; rerender(); },
  'vai-giorno': (el) => {
    const g = document.getElementById(el.dataset.id);
    if (!g) return;
    const alto = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t')) || 0) + 60;
    scrollTo({ top: g.getBoundingClientRect().top + scrollY - alto, behavior: reduceMotion ? 'auto' : 'smooth' });
  },
  settings: openSettings,
  backup: openBackup,
  logout: () => { closeSheet(); localStorage.removeItem('scatti'); store.signOut(); },
  'quick-add': openQuickAdd,
  'quick-trip-memory': () => { const v = viaggiOrdinati()[0]; if (v) openAddChooser(v); },
  'trip-new': () => openTripEditor(),
  'trip-edit': (el) => openTripEditor(trovaViaggio(el.dataset.id)),
  canzone: (el) => openCanzone(trovaViaggio(el.dataset.id)),
  'canzone-suona': (el) => { const c = trovaViaggio(el.dataset.id)?.canzone; if (c) suona(c); },
  'canzone-ferma': () => ferma(),
  'day-new': (el) => openDayEditor(trovaViaggio(el.dataset.id)),
  'day-edit': (el) => { const v = trovaViaggio(el.dataset.trip); openDayEditor(v, (v.giorni || []).find((d) => d.id === el.dataset.id)); },
  'day-del': (el) => eliminaGiornata(trovaViaggio(el.dataset.trip), el.dataset.id),
  'add-block': (el) => openAddChooser(trovaViaggio(el.dataset.id), el.dataset.day),
  'blk-edit': (el) => { const b = state.blocchi.find((x) => x.id === el.dataset.id); if (b) openBlockEditor(trovaViaggio(b.viaggio), b.tipo, { block: b }); },
  'blk-del': (el) => {
    const b = state.blocchi.find((x) => x.id === el.dataset.id);
    if (!b || !confirm('Eliminare questo ricordo?')) return;
    (b.foto || []).forEach(eliminaFoto);
    store.remove('blocchi', b.id);
  },
  'blk-move': (el) => muoviBlocco(el.dataset.id, Number(el.dataset.dir)),
  'roll-add': (el) => { const v = trovaViaggio(el.dataset.id); pickFiles(true).then((files) => caricaRullino(v, files)); },
  'roll-all': (el) => { ui.rollAll[el.dataset.id] = true; rerender(); },
  'roll-del': (el) => {
    const r = state.rullino.find((x) => x.id === el.dataset.id);
    if (!r || !confirm('Eliminare questa foto dal rullino?')) return;
    eliminaFoto(r.foto);
    store.remove('rullino', r.id);
  },
  'storia-new': () => openStoriaEditor(),
  'storia-edit': (el) => openStoriaEditor(state.storia.find((s) => s.id === el.dataset.id)),
  'storia-del': (el) => {
    const s = state.storia.find((x) => x.id === el.dataset.id);
    if (!s || !confirm(`Eliminare "${s.titolo}"?`)) return;
    eliminaFoto(s.foto);
    store.remove('storia', s.id);
  },
  'voce-new': (el) => openVoceEditor({ lista: el.dataset.lista }),
  'voce-del': (el) => store.remove('voci', el.dataset.id),
  tendina: apriTendina,
  'lista-new': () => openListaEditor(),
  'lista-edit': (el) => openListaEditor(listeAttuali().find((l) => l.id === el.dataset.id)),
  'lista-del': (el) => eliminaLista(el.dataset.id),
  'lettera-new': () => openLetteraEditor(),
  'lettera-apri': (el) => apriLettera(el.dataset.id),
  'lettera-edit': (el) => modificaLettera(el.dataset.id),
  'lettera-del': (el) => eliminaLettera(el.dataset.id),
  'lettera-riprova': (el) => { testi.delete(el.dataset.id); rerender(); },
  todo: (el) => {
    const voce = state.voci.find((x) => x.id === el.dataset.id);
    if (!voce) return;
    if (ui.edit) { openVoceEditor({ voce }); return; }
    const fatto = !voce.fatto;
    el.classList.toggle('done', fatto);
    el.classList.add('anim');
    el.setAttribute('aria-pressed', fatto);
    if (fatto) {
      const altre = vociDi(voce.lista), lista = listeAttuali().find((l) => l.id === voce.lista);
      if (lista && altre.length > 1 && altre.every((x) => x.fatto || x.id === voce.id)) granFinale(lista, altre.length, el.querySelector('.check'));
      else festeggia(el.querySelector('.check'));
    }
    ui.holdUntil = Date.now() + 450; // lascia finire l'animazione prima di ridisegnare
    store.update('voci', voce.id, { fatto });
  },
};
// azioni che dal menu aprono un altro foglio: il foglio resta aperto e cambia contenuto
const apronoFoglio = new Set(['quick-trip-memory', 'trip-new', 'storia-new', 'voce-new', 'lettera-new', 'backup']);

document.addEventListener('click', (e) => {
  const z = e.target.closest('[data-zoom]');
  if (z && app.contains(z) && !e.target.closest('[data-action]')) {
    const all = [...app.querySelectorAll('[data-zoom]')].map((x) => x.dataset.zoom);
    openLightbox(all, Math.max(0, all.indexOf(z.dataset.zoom)));
    return;
  }
  const act = e.target.closest('[data-action]');
  if (act && azioni[act.dataset.action]) {
    e.preventDefault();
    if (sheet.contains(act) && !act.closest('form') && !apronoFoglio.has(act.dataset.action)) closeSheet();
    azioni[act.dataset.action](act);
    return;
  }
  const link = e.target.closest('a[href^="#"]');
  if (!link) return;
  e.preventDefault();
  closeSheet();
  if (link.hasAttribute('data-back')) { goBack(link.getAttribute('href')); return; }
  go(link.getAttribute('href'), link.closest('.tabbar') ? 'tab' : 'forward');
});

// Tocchi affidabili su iPhone: Safari a volte non trasforma un tocco in "click"
// (per esempio se nello stesso istante una foto finisce di caricarsi). Per pulsanti, link e foto
// riconosciamo noi il tocco breve e lo eseguiamo subito.
let tocco = null;
document.addEventListener('touchstart', (e) => {
  if (e.touches.length !== 1) { tocco = null; return; }
  const t = e.touches[0];
  tocco = { x: t.clientX, y: t.clientY, quando: Date.now() };
}, { passive: true });
document.addEventListener('touchmove', (e) => {
  if (!tocco) return;
  const t = e.touches[0];
  if (Math.hypot(t.clientX - tocco.x, t.clientY - tocco.y) > 10) tocco = null;
}, { passive: true });
document.addEventListener('touchend', (e) => {
  const t = tocco;
  tocco = null;
  if (!t || Date.now() - t.quando > 700) return;
  const el = e.target.closest('button, a[href], [data-zoom], [data-action]');
  if (!el || el.closest('label, .lightbox') || el.target === '_blank') return; // file, visore e link esterni: li lascia a iPhone
  e.preventDefault();
  el.click();
}, { passive: false });

// Swipe dal bordo sinistro per tornare indietro quando l'app è sulla schermata Home
if (standalone) {
  let sx = null, dx = 0;
  addEventListener('touchstart', (e) => {
    if (!INDIETRO[parse().view] || !sheet.hidden || !lb.hidden || document.body.dataset.giro) return;
    const t = e.touches[0];
    if (t.clientX < 24) { sx = t.clientX; dx = 0; app.style.transition = 'none'; }
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (sx === null) return;
    dx = Math.max(0, e.touches[0].clientX - sx);
    app.style.transform = `translateX(${dx}px)`;
  }, { passive: true });
  addEventListener('touchend', () => {
    if (sx === null) return;
    sx = null;
    app.style.transition = 'transform .3s cubic-bezier(.2,.8,.2,1)';
    app.style.transform = '';
    if (dx > 90) { app.style.transition = 'none'; goBack(INDIETRO[parse().view] || '#/'); }
  });
}

/* ───────── il giro guidato ─────────
   Parte da solo una volta sola, per chi ha scritto giro: 'da-fare' nella propria scheda (config/membri), e solo se l'app
   è aperta dalla Home del telefono: in Safari non si consuma. Aggiungendo ?giro all'indirizzo si rivede senza segnare niente. */
const giroProva = new URLSearchParams(location.search).has('giro');
function daGuidare() {
  return !giro && state.ready && !!state.user && !state.denied
    && (giroProva || (standalone && state.membri?.[store.uid()]?.giro === 'da-fare'));
}
async function avviaGiro() {
  giro = 'carico'; // resta la schermata di avvio finché non è pronto
  const io = store.uid();
  try {
    const { guida } = await import('./giro.js');
    await guida({
      vai(hash, dir = 'forward') {
        const daAvvio = giro === 'carico';
        giro = 'via';
        history.replaceState(null, '', hash); // niente cronologia: alla fine non si torna indietro negli esempi
        ui.edit = false;
        const mostra = () => { render(); scrollTo(0, 0); };
        if (daAvvio) mostra(); else transition(dir, mostra);
      },
      azione: (nome, el) => azioni[nome](el),
      apriLettera, apriTendina, chiudiTendina,
      tendinaAperta: () => tdAperta,
      // chi fa da guida può avere una foto sua (guida), diversa da quella delle lettere
      figuraAltro() {
        const u = Object.keys(state.membri || {}).find((x) => x !== store.uid());
        return state.membri?.[u]?.guida?.url ? state.membri[u].guida : figuraDi(u);
      },
      scatti: ricordaScatti,
      fine() {
        giro = 'fatto';
        store.finisciEsempi();
        testi.clear();
        appenaAperte.clear();
        if (!giroProva) store.set('config', 'membri', { [io]: { giro: store.stamp() } });
        history.replaceState(null, '', '#/');
        cambioPagina(() => { render(); scrollTo(0, 0); });
      },
    });
  } catch (e) {
    console.error(e); // si riprova alla prossima apertura
  }
  if (giro !== 'fatto') { giro = 'fatto'; store.finisciEsempi(); render(); }
}

/* ───────── avvio ───────── */
store.onChange(scheduleRender);
render();
store.init().then(render).catch((e) => {
  console.error(e);
  app.innerHTML = `<section class="login"><div class="login-inner"><h1 class="brand">${brand}</h1><p class="login-sub">Non riesco a collegarmi. Controlla la connessione e riapri l’app.</p></div></section>`;
});
