// Il giro guidato: si vede una volta sola, la prima volta che si apre l'app dalla Home del telefono.
// Mostra dei ricordi di esempio tenuti solo in memoria (store.iniziaEsempi): quello che si tocca qui
// non arriva mai ai ricordi veri, che alla fine tornano al loro posto.
// Le tre copertine con le persone stanno in Firebase (esempi/foto), non in questo archivio pubblico.
import * as store from './store.js';
import { state } from './store.js';

const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
const aspetta = (t) => new Promise((r) => setTimeout(r, t));
const entro = (p, t) => Promise.race([Promise.resolve(p).catch(() => null), aspetta(t).then(() => null)]);
const el = (tag, classe, dentro) => { const x = document.createElement(tag); x.className = classe; dentro?.append(x); return x; };

/* ───────── gli esempi (inventati; foto libere di Wikimedia Commons) ───────── */
const wk = (path, name) => {
  const u = (w) => `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${name}/${w}px-${name}`;
  return { url: u(1280), thumb: u(500) };
};
const F = {
  porto: wk('7/77', 'Buildings_near_Kauppatori_and_Helsinki_Cathedral_20100825_1.jpg'),
  fortezza: wk('d/d0', 'Suomenlinna_muurit.jpg'),
  roccia: wk('d/dc', 'Temppeliaukio_church_interior.jpg'),
  sauna: wk('e/e4', 'L%C3%B6yly_in_Hernesaari%2C_Helsinki%2C_Finland%2C_2022_May_-_2.jpg'),
  ruota: wk('3/34', 'Riesenrad_Wiener_Prater_2020-07-12_d.jpg'),
  bellagio: wk('e/e7', 'Town_of_Bellagio_%28Lake_Como%29_seen_from_the_lake_%2836722979021%29.jpg'),
  venezia: wk('4/4f', 'Venezia_aerial_view.jpg'),
};
const giorno = (n) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
const isoDi = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const CANZONE = { id: 1206261720, titolo: 'Chiatta', artista: 'Tony Tammaro', mini: 'https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/28/a3/d5/28a3d580-f40b-d092-207e-e7962203251f/859719465675_cover.jpg/100x100bb.jpg', copertina: 'https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/28/a3/d5/28a3d580-f40b-d092-207e-e7962203251f/859719465675_cover.jpg/600x600bb.jpg', anteprima: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/e4/62/bf/e462bf28-75f6-ffdf-0668-8ac724cb615c/mzaf_11559566861617074846.plus.aac.p.m4a', link: 'https://music.apple.com/it/album/chiatta/1206261302?i=1206261720&uo=4' };

function esempi(mie) {
  const io = store.uid();
  const altro = Object.keys(state.membri || {}).find((u) => u !== io) || 'altro';
  const mioNome = state.membri?.[io]?.nome || 'My';
  let n = 0;
  const b = (viaggio, g, tipo, dati) => ({ id: `es-b${++n}`, viaggio, giorno: g, tipo, ordine: n, ...dati });
  const v = (lista, testo, fatto = false) => ({ id: `es-v${++n}`, lista, testo, fatto, creato: n });
  const lettere = [
    { id: 'es-l1', autore: altro, quando: giorno(0), busta: 'Per la tua prima volta qui', creato: Date.now() - 12 * 864e5, figura: mie.figura || null,
      testo: mie.lettera || `Ciao ${mioNome},\n\nquesta è una lettera di prova, ma quelle vere funzionano proprio così: la scrivi quando vuoi e scegli il giorno in cui si apre.\n\nPuò essere domani, oppure fra dieci anni.` },
    { id: 'es-l2', autore: altro, quando: giorno(40), busta: 'Questa è ancora chiusa', creato: Date.now() - 864e5, testo: '' },
  ];
  return {
    coppia: { ...state.coppia, inizio: state.coppia?.inizio || '2023-06-10', tendina: (state.coppia?.tendina || []).map((f, i) => (i ? f : { ...f, prima: true })) }, // nella tendina una foto vostra vera
    membri: {
      ...state.membri,
      [io]: { ...state.membri?.[io], nome: mioNome },
      [altro]: { ...state.membri?.[altro], nome: state.membri?.[altro]?.nome || 'Vi' },
    },
    viaggi: [
      { id: 'es-helsinki', citta: 'Helsinki', paese: 'Finlandia', dal: '2024-08-09', al: '2024-08-12', accento: '#2f6f8f', copertina: mie.helsinki || F.porto,
        sottotitolo: 'Vento in faccia, saune e un sole che non voleva tramontare.', canzone: CANZONE,
        giorni: [{ id: 'h1', titolo: 'Il porto e la cattedrale', data: '2024-08-09' }, { id: 'h2', titolo: 'In barca a Suomenlinna', data: '2024-08-10' }, { id: 'h3', titolo: 'Sauna e tuffo', data: '2024-08-12' }] },
      { id: 'es-vienna', citta: 'Vienna', paese: 'Austria', dal: '2023-12-05', al: '2023-12-08', accento: '#a8323e', copertina: mie.vienna || F.ruota, sottotitolo: 'Mercatini e torta prima di cena.', giorni: [] },
      { id: 'es-como', citta: 'Como', paese: 'Italia', dal: '2023-06-23', al: '2023-06-25', accento: '#7a5a3c', copertina: mie.como || F.bellagio, sottotitolo: 'Un lago intero e nessuna fretta.', giorni: [] },
    ],
    blocchi: [
      b('es-helsinki', 'h1', 'testo', { testo: 'Atterrati alle dieci di sera con il sole ancora alto. Abbiamo lasciato le valigie e siamo usciti subito.' }),
      b('es-helsinki', 'h1', 'foto', { foto: [F.porto], didascalia: 'Il porto, con la cattedrale che spunta dietro' }),
      b('es-helsinki', 'h1', 'frase', { testo: 'Ma quando fa buio qui?', autore: 'alle undici di sera' }),
      b('es-helsinki', 'h1', 'luogo', { nome: 'Cattedrale di Helsinki', nota: 'Seduti sui gradini fino a mezzanotte', lat: 60.1704, lng: 24.9522 }),
      b('es-helsinki', 'h2', 'foto', { foto: [F.fortezza], didascalia: 'Le mura della fortezza sul mare' }),
      b('es-helsinki', 'h2', 'biglietto', { titolo: 'Traghetto', dettaglio: 'Kauppatori → Suomenlinna', prezzo: '5,20 €' }),
      b('es-helsinki', 'h3', 'foto', { foto: [F.sauna], didascalia: 'La sauna sul mare' }),
      b('es-helsinki', 'h3', 'frase', { testo: 'Non sento più le gambe. Rifacciamolo.', autore: 'uscendo dall’acqua' }),
    ],
    rullino: [F.porto, F.fortezza, F.roccia, F.sauna].map((foto, i) => ({ id: `es-r${i}`, viaggio: 'es-helsinki', foto, creato: i })),
    storia: [
      { id: 'es-s1', data: '2023-05-01', soloMese: true, titolo: 'Il primo messaggio', testo: 'Una risposta a una storia, poi tre ore di chat.' },
      { id: 'es-s2', data: '2023-06-10', titolo: 'Il primo appuntamento', testo: 'Un caffè che è diventato una cena.' },
      { id: 'es-s3', data: '2024-02-17', titolo: 'Venezia in giornata', testo: 'Treno alle sei, ritorno a mezzanotte, nessun rimpianto.', foto: F.venezia },
    ],
    liste: [],
    voci: [
      v('dove', 'Parigi in primavera'), v('dove', 'Una notte in rifugio sulle Dolomiti'), v('dove', 'Mercatini di Natale a Vienna', true),
      v('cucinare', 'Ramen da zero'), v('cucinare', 'Tiramisù', true),
      v('fare', 'Una maratona di film sotto la coperta', true), v('fare', 'Un corso di ceramica', true), v('fare', 'Picnic al tramonto'),
    ],
    lettere: lettere.map(({ id, autore, quando, busta, creato, figura = null }) => ({ id, autore, apre: isoDi(quando), busta, creato, figura, aperta: null })),
    lettere_testi: Object.fromEntries(lettere.map(({ id, autore, quando, testo }) => [id, { autore, apreIl: quando, testo }])),
  };
}

/* ───────── la guida: una carta che spiega e una finestrella sulla cosa di cui parla ───────── */
class Salta extends Error {}
const NOI = '.home .dietro img, .hero-home'; // il carretto e la scheda dei giorni
let strato, buco, carta, inAscolto = null, segue = 0;

function monta(figura) {
  strato = el('div', 'giro', document.body);
  buco = el('button', 'gi-buco', strato);
  buco.type = 'button';
  buco.hidden = true;
  carta = el('div', 'gi-carta', strato);
  carta.setAttribute('role', 'dialog');
  carta.setAttribute('aria-labelledby', 'giTitolo');
  carta.tabIndex = -1;
  carta.hidden = true;
  if (figura?.url) {
    const g = el('div', 'gi-guida', carta), i = el('img', '', g);
    i.alt = '';
    i.src = figura.url;
    g.style.setProperty('--testa', Number(figura.testa) || 0.5);
  }
  el('div', 'gi-dentro', carta);
  strato.addEventListener('click', (e) => {
    if (e.target.closest('.gi-salta')) {
      if (confirm('Vuoi saltare il giro? Si vede solo questa volta.')) inAscolto?.no(new Salta());
    } else if (e.target.closest('.gi-buco, .gi-avanti')) inAscolto?.si();
  });
}

// scorre da solo, piano, così si vede passare la pagina
function scorri(y, durata) {
  const da = scrollY, a = Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight));
  if (calma || Math.abs(a - da) < 4) { scrollTo(0, a); return Promise.resolve(); }
  return new Promise((r) => {
    const t0 = performance.now();
    const passo = () => {
      const t = Math.min(1, (performance.now() - t0) / durata);
      scrollTo(0, da + (a - da) * (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2));
      if (t < 1) requestAnimationFrame(passo); else r();
    };
    passo();
  });
}

function nascondi() {
  clearInterval(segue);
  buco.hidden = true;
  carta.hidden = true;
}

let capitolo = 0;
// Un passo: titolo, due righe, e se serve la finestrella su un punto della pagina. Finisce toccando il pulsante o la finestrella.
async function passo({ titolo, testo = '', su = '', tasto = 'Avanti', invito = '', bordo = 8, finche = null, alTocco = null, salta = true }) {
  const cose = () => (su ? [...document.querySelectorAll(su)] : []);
  // il riquadro che le contiene tutte (la scheda dei giorni e il carretto che le sta sopra)
  const dove = () => {
    const r = cose().map((x) => x.getBoundingClientRect());
    if (!r.length) return null;
    const sx = Math.min(...r.map((x) => x.left)), alto = Math.min(...r.map((x) => x.top));
    return { sx, alto, w: Math.max(...r.map((x) => x.right)) - sx, h: Math.max(...r.map((x) => x.bottom)) - alto };
  };
  const n = CAPITOLI.length - 1;
  carta.querySelector('.gi-dentro').innerHTML = `
    <div class="gi-punti" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i${i < capitolo ? ' class="si"' : ''}></i>`).join('')}</div>
    <h2 id="giTitolo"></h2>${testo ? '<p></p>' : ''}
    <div class="gi-piede">${salta ? '<button class="gi-salta" type="button">Salta</button>' : '<span></span>'}${tasto ? '<button class="gi-avanti" type="button"></button>' : '<span class="gi-invito"></span>'}</div>`;
  carta.querySelector('h2').textContent = titolo;
  if (testo) carta.querySelector('p').textContent = testo;
  carta.querySelector(tasto ? '.gi-avanti' : '.gi-invito').textContent = tasto || invito;

  // la pagina si sposta finché la cosa da guardare sta sopra la carta
  carta.classList.remove('su', 'entra');
  carta.style.visibility = 'hidden';
  carta.hidden = false;
  let r = dove();
  const libero = carta.getBoundingClientRect().top - bordo - 14;
  const ferma = cose()[0] && getComputedStyle(cose()[0]).position === 'fixed';
  if (r && !ferma && (r.alto < 0 || r.alto + r.h > libero)) await scorri(scrollY + r.alto - Math.max(64, Math.min(innerHeight * 0.26, libero - r.h)), 520);
  carta.style.visibility = '';
  const segui = () => {
    r = dove();
    buco.hidden = !r;
    if (!r) return;
    const angolo = Math.max(...cose().map((x) => parseFloat(getComputedStyle(x).borderRadius) || 0)) || 14;
    buco.style.cssText = `left:${r.sx - bordo}px;top:${r.alto - bordo}px;width:${r.w + bordo * 2}px;height:${r.h + bordo * 2}px;border-radius:${Math.min(32, angolo + bordo)}px`;
  };
  segui();
  carta.classList.toggle('su', !!r && r.alto + r.h > libero + 40 && r.alto + r.h / 2 > innerHeight * 0.5);
  buco.setAttribute('aria-label', titolo);
  buco.classList.toggle('chiama', !tasto || !!finche);
  void carta.offsetWidth;
  carta.classList.add('entra');
  clearInterval(segue);
  segue = setInterval(segui, 120); // le foto che arrivano possono spostare la pagina
  carta.focus({ preventScroll: true });

  let guarda;
  try {
    await new Promise((si, no) => {
      inAscolto = { si: () => { alTocco?.(); si(); }, no }; // alTocco parte dentro il tocco: iPhone altrimenti non fa suonare
      if (finche) guarda = setInterval(() => finche() && si(), 80);
    });
  } finally {
    inAscolto = null;
    clearInterval(guarda);
    nascondi();
  }
}

// lascia leggere e scorrere la pagina con calma: resta solo un pulsante in basso
async function leggi() {
  strato.classList.add('libero');
  const b = el('button', 'gi-avanti gi-letto', strato);
  b.type = 'button';
  b.textContent = 'Ho letto';
  try { await new Promise((si, no) => { inAscolto = { si, no }; }); } finally {
    inAscolto = null;
    b.remove();
    strato.classList.remove('libero');
  }
}

/* ───────── il giro ───────── */
let a; // gli strumenti dell'app: vai, azione, tendina…
let voce = null; // la lettera letta da chi l'ha scritta, se è stata registrata
// iPhone fa suonare solo dentro un tocco: la si avvia muta quando si tocca il sigillo, e parte davvero a lettera aperta
function preparaVoce() {
  if (!voce) return;
  voce.muted = true;
  voce.play().then(() => { voce.pause(); voce.currentTime = 0; }).catch((e) => { console.warn(e); voce = null; });
}
function parla() {
  if (!voce) return;
  voce.currentTime = 0;
  voce.muted = false; // non prima: riaccesa subito dopo la prova muta, se ne sentiva l'inizio due volte
  voce.onplaying = () => { document.body.dataset.parla = '1'; };
  voce.onpause = voce.onended = () => { delete document.body.dataset.parla; };
  voce.play().catch((e) => console.warn(e));
}
const zitto = () => voce?.pause();
document.addEventListener('visibilitychange', () => { if (document.hidden) zitto(); });

async function benvenuto() {
  // sotto intanto si prepara la Home di esempio
  a.vai('#/');
  const s = el('section', 'gi-benvenuto', strato);
  const nome = state.membri?.[store.uid()]?.nome || '';
  s.innerHTML = `<div class="gi-b-testo"><h1></h1><p>Ho fatto un posto solo per noi due. Prima di riempirlo ti faccio vedere come funziona: vaaaaiii</p>
      <button class="gi-avanti" type="button">Fammi vedere</button><button class="gi-salta" type="button">Salta</button></div>`;
  s.querySelector('h1').textContent = nome ? `Ciao ${nome}` : 'Ciao';
  const chi = a.figuraAltro();
  if (chi?.url) { const i = el('img', 'gi-b-figura', s); i.alt = ''; i.src = (chi.pura || chi).url; }
  await new Promise((si, no) => { inAscolto = { si, no }; });
  inAscolto = null;
  s.querySelector('.gi-avanti').textContent = 'Un attimo…';
  await entro(a.pronto, 5000);
  // parte l'apertura a scatti: copre tutto da sola, poi sotto c'è già la Home
  window.apertura?.();
  await aspetta(60);
  s.remove();
  while (document.querySelector('.avvio')) await aspetta(80);
}

async function casa() {
  a.vai('#/');
  await aspetta(500);
  if (localStorage.getItem('scatti') && !calma) {
    await passo({ titolo: 'Si apre così, ogni volta', testo: 'Quattro scatti nostri. Se hai fretta tocchi lo schermo e li salti. Quello che vedi adesso è di esempio, alla fine sparisce.' });
  } else await passo({ titolo: 'Questa è casa', testo: 'Quello che vedi adesso è di esempio, alla fine sparisce.' });
  await passo({ titolo: 'I giorni si contano da soli', testo: 'Quelli sul carretto siamo noi… a Helsinki, viiiiaaaaa', su: NOI, bordo: 8 });
}

async function tendina() {
  a.vai('#/');
  await aspetta(350);
  document.body.dataset.giro = 'tendina';
  await passo({ titolo: 'Tira giù la pagina', testo: 'Metti il dito in alto e trascina verso il basso, come una tenda.', su: '.linguetta', bordo: 2, tasto: 'Falla scendere tu', finche: a.tendinaAperta });
  a.apriTendina();
  await aspetta(calma ? 600 : 2300);
  document.body.dataset.giro = '1';
  await passo({ titolo: 'Ogni volta un’altra foto' });
  a.chiudiTendina();
  await aspetta(520);
}

async function lettera() {
  a.vai('#/');
  await aspetta(300);
  await passo({ titolo: 'C’è una lettera per te', testo: 'Ce le scriviamo quando vogliamo, e si aprono solo nel giorno scelto.', su: '.lc-su', tasto: '', invito: 'Tocca la lettera', bordo: 4 });
  a.vai('#/lettere/es-l1');
  await aspetta(700);
  await passo({ titolo: 'Aprila', testo: voce ? 'Oggi è il giorno giusto. Alza il volume.' : 'Oggi è il giorno giusto.', su: '.busta-palco .busta', tasto: '', invito: 'Tocca il sigillo', bordo: 14, alTocco: preparaVoce });
  await a.apriLettera('es-l1');
  await aspetta(600);
  parla();
  await aspetta(calma ? 0 : 2000);
  try { await leggi(); } finally { zitto(); }
  await passo({ titolo: 'Fino a quel giorno è chiusa', testo: 'Nemmeno l’app può leggerla prima. Le tue le scrivi dalla prima pagina, con Scrivi.' });
}

async function viaggi() {
  a.vai('#/viaggi');
  await aspetta(650);
  await passo({ titolo: 'I nostri viaggi', testo: 'Ognuno ha la sua pagina. Per aggiungerne uno c’è il + qui in alto.', su: '.head-row .piu-btn' });
  await passo({ titolo: 'Entriamo in uno', testo: 'Prova con questo.', su: '.trip-list > :first-child', tasto: '', invito: 'Tocca la foto', bordo: 5 });
}

async function viaggio() {
  a.vai('#/viaggi/es-helsinki');
  await aspetta(calma ? 700 : 3000);
  await passo({ titolo: 'Il nome passa dietro di noi', testo: 'Tu scegli la foto di copertina.' });
  await passo({ titolo: 'Ogni viaggio ha la sua canzone', testo: 'La nostra la scegliamo insieme.', su: '.cz-su', tasto: '', invito: 'Tocca il disco', bordo: 4,
    alTocco: () => a.azione('canzone-suona', document.querySelector('.cz-su')) }); // la musica resta mentre scorrono i ricordi
  await aspetta(calma ? 900 : 2800);
  await scorri(innerHeight * 1.75, 3600);
  await aspetta(250);
  await passo({ titolo: 'Dentro c’è tutto', testo: 'Giorno per giorno: foto, frasi, posti, biglietti. Con il + aggiungi quello che vuoi.', su: '.fab', bordo: 6 });
}

async function insieme() {
  a.vai('#/insieme', 'tab');
  await aspetta(500);
  const daFare = (lista) => state.voci.find((x) => x.lista === lista && !x.fatto);
  const tocca = async (voce, attesa) => {
    const x = voce && document.querySelector(`.todo[data-id="${voce.id}"]`);
    if (x) a.azione('todo', x);
    await aspetta(attesa);
  };
  let voce = daFare('dove');
  await passo({ titolo: 'Le cose da fare insieme', testo: 'Quando ne abbiamo fatta una, la spunti.', su: `.todo[data-id="${voce?.id}"]`, tasto: '', invito: 'Spunta questa', bordo: 2 });
  await tocca(voce, calma ? 600 : 3000);
  voce = daFare('fare');
  await passo({ titolo: 'E se la lista è finita', testo: 'Qui manca solo l’ultima.', su: `.todo[data-id="${voce?.id}"]`, tasto: '', invito: 'Spunta anche questa', bordo: 2 });
  await tocca(voce, 600);
  while (document.querySelector('.finale')) await aspetta(100);
}

async function storia() {
  a.vai('#/storia', 'tab');
  await aspetta(700);
  await passo({ titolo: 'La nostra storia', testo: 'I momenti importanti, dal primo messaggio in poi.' });
  await scorri(1e6, 2600);
  await aspetta(calma ? 200 : 1500);
  await passo({ titolo: 'E continua', testo: 'Il prossimo momento dobbiamo ancora viverlo.', su: '.continua', bordo: 0 });
}

async function svuota() {
  a.vai('#/', 'tab');
  await aspetta(600);
  await passo({ titolo: 'Adesso tocca a noi', testo: 'Tutto quello che hai visto era di esempio. Lo tolgo e restiamo solo noi.', tasto: 'Svuota' });
  const cadono = [...document.querySelectorAll('#app .home > :is(.lettere-casa, .memory, .cover-card, .next-card, .add-row, .section-label), .hero-home .hh-text')]
    .filter((x) => x.getBoundingClientRect().top < innerHeight).reverse();
  if (!calma) {
    cadono.forEach((x, i) => x.animate(
      [{ transform: 'none', opacity: 1 }, { transform: `translateY(-10px) rotate(${i % 2 ? 1.5 : -1.5}deg)`, opacity: 1, offset: 0.22 }, { transform: `translateY(${innerHeight * 0.9}px) rotate(${i % 2 ? 16 : -14}deg)`, opacity: 0.9 }],
      { duration: 820, delay: i * 150, fill: 'both', easing: 'cubic-bezier(.5, 0, .9, .55)' },
    ));
    await aspetta(820 + cadono.length * 150 + 250);
  }
  a.fine(); // da qui l'app è quella vera
  await aspetta(700);
  await passo({ titolo: 'Restiamo noi due', testo: 'Quello che aggiungi lo vedo anch’io, e non si perde nemmeno se cambi telefono.', su: NOI, tasto: 'Comincio', salta: false });
}

const CAPITOLI = [benvenuto, casa, tendina, lettera, viaggi, viaggio, insieme, storia, svuota];
const SEGNO = 'giro-capitolo';

// strumenti: { vai, azione, apriLettera, apriTendina, chiudiTendina, tendinaAperta, figuraAltro, scatti, fine }
export async function guida(strumenti) {
  const [foto, letta] = await Promise.all(['foto', 'voce'].map((x) => entro(store.get('esempi', x), 6000)));
  const mie = foto || {};
  voce = letta?.audio ? new Audio(URL.createObjectURL(await (await fetch(letta.audio)).blob())) : null;
  const pronte = [mie.helsinki, mie.como, mie.vienna].filter(Boolean).flatMap((f) => [f.url, f.dietro?.url]).concat(mie.figura?.url, mie.figura?.pura?.url);
  [...(state.coppia?.facce || []).map((f) => f.url), F.porto.url, F.fortezza.url].forEach((u) => { if (u) new Image().src = u; });
  let finito = false;
  a = { ...strumenti,
    pronto: Promise.all([strumenti.scatti(), ...pronte.filter(Boolean).map((u) => { const i = new Image(); i.src = u; return i.decode().catch(() => {}); })]),
    fine: () => { if (!finito) { finito = true; localStorage.removeItem(SEGNO); strumenti.fine(); } } };
  document.body.dataset.giro = '1';
  const sotto = ['app', 'tabbar', 'topbar'].map((id) => document.getElementById(id));
  sotto.forEach((x) => { x.inert = true; }); // durante il giro si tocca solo quello che indica la guida
  monta(a.figuraAltro());
  store.iniziaEsempi(esempi(mie));
  // se il telefono chiude l'app a metà si riparte dallo stesso punto
  capitolo = Math.min(CAPITOLI.length - 1, Math.max(0, Number(localStorage.getItem(SEGNO)) || 0));
  try {
    for (; capitolo < CAPITOLI.length; capitolo++) {
      localStorage.setItem(SEGNO, capitolo);
      await CAPITOLI[capitolo]();
    }
  } catch (e) {
    if (!(e instanceof Salta)) console.error(e);
  } finally {
    clearInterval(segue);
    document.querySelector('.finale')?.remove();
    document.documentElement.classList.remove('notte');
    a.chiudiTendina();
    a.fine();
    delete document.body.dataset.giro;
    sotto.forEach((x) => { x.inert = false; });
    strato.classList.add('via');
    setTimeout(() => strato.remove(), 350);
  }
}
