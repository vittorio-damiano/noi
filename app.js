import { viaggi, storia, insieme, inizio, unAnnoFa as ricordo } from './data.js?v=3';

const app = document.getElementById('app');
const tabbar = document.getElementById('tabbar');
const sheet = document.getElementById('sheet');
const backdrop = document.getElementById('sheetBackdrop');
const toastEl = document.getElementById('toast');
const themeMeta = document.querySelector('meta[name="theme-color"]');

const canTransition = 'startViewTransition' in document;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const scrollMemo = new Map();
let depth = 0; // quante pagine abbiamo aperto dentro l'app (per il tasto indietro)

history.scrollRestoration = 'manual';

/* ───────── utilità ───────── */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ico = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 20.5s-6-5.4-6-10a6 6 0 0 1 12 0c0 4.6-6 10-6 10z"/><circle cx="12" cy="10.5" r="2.2"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4L19 7"/></svg>',
};

function photo(src, alt, { cls = '', vt = '', eager = false } = {}) {
  const style = vt ? ` style="view-transition-name:${vt};view-transition-class:cover"` : '';
  return `<div class="ph ${cls}"${style}><img src="${esc(src)}" alt="${esc(alt)}" ${eager ? '' : 'loading="lazy"'} decoding="async" onerror="this.remove()"></div>`;
}

const fmtData = (d, opts) => new Date(d).toLocaleDateString('it-IT', opts);
const giorniTra = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);

/* ───────── percorsi ───────── */
function parse(hash = location.hash) {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'viaggi' && parts[1]) return { section: 'viaggi', view: 'viaggio', id: decodeURIComponent(parts[1]) };
  if (['viaggi', 'storia', 'insieme'].includes(parts[0])) return { section: parts[0], view: parts[0] };
  return { section: 'home', view: 'home' };
}

const views = { home: viewHome, viaggi: viewViaggi, viaggio: viewViaggio, storia: viewStoria, insieme: viewInsieme };

function render() {
  const r = parse();
  document.body.dataset.section = r.section;
  document.body.dataset.view = r.view;
  app.innerHTML = views[r.view](r);
  tabbar.querySelectorAll('a').forEach((a) => {
    if (a.dataset.tab === r.section) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  const trip = app.querySelector('.trip');
  document.body.style.setProperty('--sheet-accent', trip ? trip.style.getPropertyValue('--accent') : '');
  themeMeta.content = getComputedStyle(document.body).getPropertyValue('--bg').trim();
  document.title = r.view === 'viaggio' ? `${viaggi.find((v) => v.id === r.id)?.citta ?? 'Viaggio'} · Noi` : 'Noi';
}

function transition(dir, update) {
  if (!canTransition || reduceMotion) { update(); return; }
  document.documentElement.dataset.dir = dir;
  const t = document.startViewTransition(update);
  t.finished.finally(() => delete document.documentElement.dataset.dir);
}

function go(hash, dir = 'forward') {
  const current = location.hash || '#/';
  if (hash === current) { scrollTo({ top: 0, behavior: 'smooth' }); return; }
  scrollMemo.set(current, scrollY);
  history.pushState(null, '', hash);
  depth++;
  transition(dir, () => { render(); scrollTo(0, 0); });
}

function goBack(fallback) {
  if (depth > 0) history.back();
  else go(fallback, 'back');
}

addEventListener('popstate', () => {
  depth = Math.max(0, depth - 1);
  const target = location.hash || '#/';
  transition('back', () => { render(); scrollTo(0, scrollMemo.get(target) || 0); });
});

/* ───────── viste ───────── */
function coverCard(v, { eager = false } = {}) {
  return `
    <a class="cover-card" href="#/viaggi/${esc(v.id)}" style="--accent:${esc(v.accento)}">
      ${photo(v.copertina, v.citta, { vt: `cover-${v.id}`, eager })}
      <div class="cover-text">
        <p class="kicker">${esc(v.paese)} · ${esc(v.quando)}</p>
        <h2 class="cover-title" style="view-transition-name:title-${esc(v.id)}">${esc(v.citta)}</h2>
      </div>
    </a>`;
}

function viewHome() {
  const oggi = new Date();
  const giorni = giorniTra(inizio, oggi);
  const unAnnoFa = new Date(oggi); unAnnoFa.setFullYear(oggi.getFullYear() - 1);
  return `
    <section class="page home">
      <header>
        <p class="kicker">${esc(fmtData(oggi, { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
        <h1 class="display">Noi due</h1>
      </header>
      <span class="demo-note">Contenuti dimostrativi inventati</span>

      <div class="counter card">
        <span class="counter-num">${giorni.toLocaleString('it-IT')}</span>
        <span class="counter-label">giorni insieme<br><small>dal ${esc(fmtData(inizio, { day: 'numeric', month: 'long', year: 'numeric' }))}</small></span>
      </div>

      <h2 class="section-label">Un anno fa oggi</h2>
      <article class="memory card">
        ${photo(ricordo.foto, 'Un anno fa')}
        <div class="memory-body">
          <p class="memory-date">${esc(fmtData(unAnnoFa, { day: 'numeric', month: 'long', year: 'numeric' }))}</p>
          <p class="memory-text">${esc(ricordo.testo)}</p>
        </div>
      </article>

      <h2 class="section-label">Ultimo viaggio</h2>
      ${coverCard(viaggi[0])}

      <button class="add-row" data-action="add">${ico.plus.replace('<svg', '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"')} Aggiungi un ricordo</button>
    </section>`;
}

function viewViaggi() {
  const totGiorni = viaggi.reduce((n, v) => n + giorniTra(v.dal, v.al) + 1, 0);
  return `
    <section class="page">
      <header>
        <p class="kicker">La nostra rivista</p>
        <h1 class="display">Viaggi</h1>
        <p class="page-sub">${viaggi.length} viaggi · ${totGiorni} giorni in giro insieme</p>
      </header>
      <div class="trip-list">
        ${viaggi.map((v, i) => coverCard(v, { eager: i < 2 })).join('')}
      </div>
      <button class="add-row new-trip" data-action="soon">${ico.plus.replace('<svg', '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"')} Nuovo viaggio</button>
    </section>`;
}

function block(b) {
  switch (b.tipo) {
    case 'testo':
      return `<div class="b-text"><p>${esc(b.testo)}</p></div>`;
    case 'foto':
      return `<figure class="b-photo${b.verticale ? ' tall' : ''}">${photo(b.src, b.didascalia || '')}${b.didascalia ? `<figcaption>${esc(b.didascalia)}</figcaption>` : ''}</figure>`;
    case 'coppia':
      return `<figure class="b-pair"><div class="pair">${b.foto.map((s) => photo(s, '')).join('')}</div>${b.didascalia ? `<figcaption>${esc(b.didascalia)}</figcaption>` : ''}</figure>`;
    case 'luogo': {
      const url = `https://maps.apple.com/?q=${encodeURIComponent(b.nome)}&ll=${b.lat},${b.lng}`;
      return `<a class="b-place" href="${url}" target="_blank" rel="noopener"><span class="icon-tile">${ico.pin}</span><span><h3>${esc(b.nome)}</h3>${b.nota ? `<p>${esc(b.nota)}</p>` : ''}<p class="open">Apri in Mappe</p></span></a>`;
    }
    case 'frase':
      return `<figure class="b-quote"><blockquote>${esc(b.testo)}</blockquote>${b.autore ? `<cite>— ${esc(b.autore)}</cite>` : ''}</figure>`;
    case 'biglietto':
      return `<div class="b-ticket"><div class="t-main"><small>Biglietto</small><b>${esc(b.titolo)}</b><span>${esc(b.dettaglio || '')}</span></div><div class="t-side">${esc(b.prezzo || '')}</div></div>`;
    case 'link': {
      let host = b.url; try { host = new URL(b.url).hostname.replace(/^www\./, ''); } catch {}
      return `<a class="b-link" href="${esc(b.url)}" target="_blank" rel="noopener"><span class="icon-tile">${ico.link}</span><span><h3>${esc(b.titolo)}</h3><p>${esc(host)}</p></span></a>`;
    }
    default:
      return '';
  }
}

function viewViaggio({ id }) {
  const v = viaggi.find((x) => x.id === id);
  if (!v) return `<section class="page"><h1 class="display">Viaggio non trovato</h1><p><a href="#/viaggi">Torna ai viaggi</a></p></section>`;

  const blocchi = v.giorni.flatMap((g) => g.blocchi);
  const nFoto = blocchi.reduce((n, b) => n + (b.tipo === 'foto' ? 1 : b.tipo === 'coppia' ? b.foto.length : 0), 0) + (v.rullino || 0);
  const nLuoghi = blocchi.filter((b) => b.tipo === 'luogo').length;
  const nGiorni = giorniTra(v.dal, v.al) + 1;

  const shown = Math.min(9, v.rullino || 0);
  const roll = v.rullino ? `
    <section class="roll">
      <header><h2>Rullino</h2><span>${v.rullino} foto</span></header>
      <div class="roll-grid">
        ${Array.from({ length: shown }, (_, i) => {
          const pool = [v.copertina, ...blocchi.flatMap((b) => b.tipo === 'foto' ? [b.src] : b.tipo === 'coppia' ? b.foto : [])];
          const tile = photo(pool[i % pool.length].replace(/\/\d+px-/, '/500px-'), '');
          return i === shown - 1 && v.rullino > shown ? tile.replace(/<\/div>$/, `<span class="more">+${v.rullino - shown + 1}</span></div>`) : tile;
        }).join('')}
      </div>
    </section>` : '';

  return `
    <article class="trip" style="--accent:${esc(v.accento)}">
      <header class="hero">
        ${photo(v.copertina, v.citta, { vt: `cover-${v.id}`, eager: true })}
        <a href="#/viaggi" class="back-btn" data-back aria-label="Torna indietro">${ico.back}</a>
        <div class="hero-text">
          <p class="kicker">${esc(v.paese)} · ${esc(v.periodo)}</p>
          <h1 class="hero-title" style="view-transition-name:title-${esc(v.id)}">${esc(v.citta)}</h1>
          <p class="hero-sub">${esc(v.sottotitolo)}</p>
        </div>
      </header>
      <div class="trip-body">
        <ul class="stats">
          <li><b>${nGiorni}</b>giorni</li>
          <li><b>${nFoto}</b>foto</li>
          <li><b>${nLuoghi}</b>${nLuoghi === 1 ? 'luogo' : 'luoghi'}</li>
        </ul>
        ${v.giorni.map((g, i) => `
          <section class="day">
            <header class="day-head">
              <span class="day-num">Giorno ${i + 1}</span>
              <h2>${esc(g.titolo)}</h2>
              <time>${esc(g.data)}</time>
            </header>
            ${g.blocchi.map(block).join('')}
          </section>`).join('')}
        ${roll}
        <p class="trip-end">Fine del viaggio, per ora.</p>
      </div>
      <button class="fab" data-action="add" aria-label="Aggiungi un ricordo">${ico.plus}</button>
    </article>`;
}

function viewStoria() {
  return `
    <section class="page">
      <header>
        <p class="kicker">Anteprima dell'atmosfera</p>
        <h1 class="display">La nostra storia</h1>
        <p class="page-sub">Questa sezione la costruiamo dopo: per ora serve a vedere il tono.</p>
      </header>
      <ol class="timeline">
        ${storia.map((s) => `
          <li>
            <p class="kicker">${esc(s.data)}</p>
            <h3>${esc(s.titolo)}</h3>
            <p>${esc(s.testo)}</p>
            ${s.foto ? photo(s.foto, s.titolo) : ''}
          </li>`).join('')}
      </ol>
    </section>`;
}

function progress() {
  const tutte = insieme.flatMap((g) => g.voci);
  return { fatte: tutte.filter((x) => x.fatto).length, totale: tutte.length };
}

function groupHead(g) {
  const fatte = g.voci.filter((x) => x.fatto).length;
  return `<div class="group-head"><h2>${esc(g.titolo)}</h2><small>${fatte} di ${g.voci.length}</small></div>
    <div class="bar"><i style="--w:${g.voci.length ? (fatte / g.voci.length) * 100 : 0}%"></i></div>`;
}

function viewInsieme() {
  const { fatte, totale } = progress();
  return `
    <section class="page">
      <header>
        <p class="kicker">Anteprima dell'atmosfera</p>
        <h1 class="display">Insieme</h1>
        <div class="together-summary">
          <span class="ring" style="--p:${totale ? (fatte / totale) * 100 : 0}"></span>
          <p><b>${fatte} di ${totale} fatte</b>Posti, piatti e idee da vivere insieme</p>
        </div>
      </header>
      <div class="lists">
        ${insieme.map((g, gi) => `
          <div class="todo-group tint-${esc(g.colore)}" data-group="${gi}">
            ${groupHead(g)}
            ${g.voci.map((x, xi) => `
              <button class="todo${x.fatto ? ' done' : ''}" data-action="todo" data-g="${gi}" data-i="${xi}" aria-pressed="${!!x.fatto}">
                <span class="check">${ico.check}</span><span>${esc(x.t)}</span>
              </button>`).join('')}
            <button class="todo add" data-action="soon"><span class="check">${ico.plus}</span><span>Aggiungi</span></button>
          </div>`).join('')}
      </div>
    </section>`;
}

/* ───────── interazioni ───────── */
document.addEventListener('click', (e) => {
  const act = e.target.closest('[data-action]');
  if (act) {
    const a = act.dataset.action;
    if (a === 'add') openSheet();
    if (a === 'soon') { closeSheet(); toast('Arriva nel prossimo passo'); }
    if (a === 'todo') {
      const voce = insieme[act.dataset.g].voci[act.dataset.i];
      voce.fatto = !voce.fatto;
      act.classList.toggle('done', voce.fatto);
      act.setAttribute('aria-pressed', voce.fatto);
      const card = act.closest('.todo-group');
      const g = insieme[act.dataset.g];
      const fatteG = g.voci.filter((x) => x.fatto).length;
      card.querySelector('.group-head small').textContent = `${fatteG} di ${g.voci.length}`;
      card.querySelector('.bar i').style.setProperty('--w', `${(fatteG / g.voci.length) * 100}%`);
      const { fatte, totale } = progress();
      document.querySelector('.together-summary .ring').style.setProperty('--p', (fatte / totale) * 100);
      document.querySelector('.together-summary b').textContent = `${fatte} di ${totale} fatte`;
    }
    return;
  }
  const link = e.target.closest('a[href^="#"]');
  if (!link) return;
  e.preventDefault();
  if (link.hasAttribute('data-back')) return goBack(link.getAttribute('href'));
  go(link.getAttribute('href'), link.closest('.tabbar') ? 'tab' : 'forward');
});

backdrop.addEventListener('click', closeSheet);
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

function openSheet() {
  const accent = document.body.style.getPropertyValue('--sheet-accent');
  sheet.style.setProperty('--accent', accent || '');
  sheet.hidden = backdrop.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => { sheet.classList.add('open'); backdrop.classList.add('open'); }));
}
function closeSheet() {
  if (sheet.hidden) return;
  sheet.classList.remove('open'); backdrop.classList.remove('open');
  setTimeout(() => { sheet.hidden = backdrop.hidden = true; }, 450);
}

// Il foglio si chiude anche trascinandolo verso il basso
let sheetY = null;
sheet.addEventListener('touchstart', (e) => { sheetY = e.touches[0].clientY; sheet.style.transition = 'none'; }, { passive: true });
sheet.addEventListener('touchmove', (e) => {
  if (sheetY === null) return;
  const dy = Math.max(0, e.touches[0].clientY - sheetY);
  sheet.style.transform = `translateY(${dy}px)`;
}, { passive: true });
sheet.addEventListener('touchend', (e) => {
  const dy = e.changedTouches[0].clientY - sheetY;
  sheetY = null; sheet.style.transition = ''; sheet.style.transform = '';
  if (dy > 90) closeSheet();
});

let toastTimer;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
}

// Swipe dal bordo sinistro per tornare indietro, quando l'app è installata sulla Home
// (in Safari normale c'è già quello del browser).
if (standalone) {
  let sx = null, dx = 0;
  addEventListener('touchstart', (e) => {
    if (parse().view !== 'viaggio') return;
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
    if (dx > 90) { app.style.transition = 'none'; goBack('#/viaggi'); }
  });
}

render();
