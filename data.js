// CONTENUTI DIMOSTRATIVI, TUTTI INVENTATI.
// Si vedono solo finché Firebase non è collegato (firebase-config.js vuoto).
// Le foto sono immagini libere di Wikimedia Commons, usate solo come esempio.

const wk = (path, name) => {
  const u = (w) => `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${name}/${w}px-${name}`;
  return { url: u(1280), thumb: u(500) };
};

const F = {
  alfama: wk('0/07', 'Lisbon_alfalma.jpg'),
  lisbona: wk('4/41', 'Lisbon_%2836831596786%29_%28cropped%29.jpg'),
  belem: wk('6/65', 'Torre_Bel%C3%A9m_April_2009-4a.jpg'),
  pasteis: wk('0/0c', 'Pasteis_de_Belem.jpg'),
  pena: wk('3/3e', 'Sintra_-_Palacio_da_Pena_%2820332995770%29.jpg'),
  bairro: wk('6/64', 'Lisboa-Entrada_no_Bairro_Alto-20140917.jpg'),
  nyhavn: wk('a/ad', 'The_Nyhavn_Canal_3.jpg'),
  cph: wk('1/15', '2018_-_Christiansborg_from_the_Marble_Bridge.jpg'),
  orcia: wk('b/b3', 'I_cipressi_della_Val_D%27Orcia.jpg'),
  pienza: wk('e/ea', 'Pienza_italy.jpg'),
  venezia: wk('4/4f', 'Venezia_aerial_view.jpg'),
};

export const coppia = { inizio: '2021-10-09' };

export const viaggi = [
  {
    id: 'lisbona', citta: 'Lisbona', paese: 'Portogallo', dal: '2025-04-18', al: '2025-04-22',
    accento: '#c8643b', copertina: F.alfama,
    sottotitolo: 'Salite infinite, tram gialli e pastéis ancora caldi.',
    giorni: [
      { id: 'l1', titolo: 'Arrivo ad Alfama', data: '2025-04-18' },
      { id: 'l2', titolo: 'Belém e i pastéis', data: '2025-04-19' },
      { id: 'l3', titolo: 'Sintra nella nebbia', data: '2025-04-20' },
      { id: 'l4', titolo: "L'ultima sera", data: '2025-04-22' },
    ],
  },
  {
    id: 'copenaghen', citta: 'Copenaghen', paese: 'Danimarca', dal: '2024-08-09', al: '2024-08-12',
    accento: '#2f6f8f', copertina: F.nyhavn,
    sottotitolo: 'Biciclette ovunque e il sole che non voleva tramontare.',
    giorni: [{ id: 'c1', titolo: 'Nyhavn in bicicletta', data: '2024-08-09' }],
  },
  {
    id: 'val-dorcia', citta: "Val d'Orcia", paese: 'Italia', dal: '2023-06-02', al: '2023-06-04',
    accento: '#8a7a3c', copertina: F.orcia,
    sottotitolo: 'Strade bianche, cipressi e un pecorino indimenticabile.',
    giorni: [{ id: 'o1', titolo: 'Il primo viaggio', data: '2023-06-02' }],
  },
];

let n = 0;
const b = (viaggio, giorno, tipo, dati) => ({ id: `b${++n}`, viaggio, giorno, tipo, ordine: n, ...dati });

export const blocchi = [
  b('lisbona', 'l1', 'testo', { testo: "Atterrati con un'ora di ritardo e già stanchi, ma è bastato salire fino all'appartamento per dimenticarlo: finestre azzurre, panni stesi, qualcuno che cantava fado due piani sotto. (Ricordo inventato, serve solo a vedere come appare un testo lungo.)" }),
  b('lisbona', 'l1', 'foto', { foto: [F.lisbona], didascalia: "I tetti visti dall'appartamento" }),
  b('lisbona', 'l1', 'luogo', { nome: 'Miradouro de Santa Luzia', nota: 'Il primo tramonto, seduti sul muretto', lat: 38.7116, lng: -9.1301 }),
  b('lisbona', 'l1', 'frase', { testo: 'Qui ci torniamo. Promesso.', autore: 'lei, al primo tramonto' }),
  b('lisbona', 'l2', 'testo', { testo: 'Il tram 28 pieno come un uovo, poi a piedi lungo il fiume fino alla torre di Belém. E lì, la pasticceria.' }),
  b('lisbona', 'l2', 'foto', { foto: [F.belem, F.pasteis], didascalia: 'La torre e il bottino' }),
  b('lisbona', 'l2', 'biglietto', { titolo: 'Tram 28', dettaglio: 'Martim Moniz → Prazeres', prezzo: '3,10 €' }),
  b('lisbona', 'l2', 'luogo', { nome: 'Pastéis de Belém', nota: 'Sei pastéis in due. Poi altri quattro.', lat: 38.6975, lng: -9.2033 }),
  b('lisbona', 'l3', 'foto', { foto: [F.pena], didascalia: 'Il palazzo, quando la nebbia si è aperta per dieci secondi', verticale: true }),
  b('lisbona', 'l3', 'testo', { testo: 'Partiti presto per evitare la folla, arrivati insieme a tutta la folla. Ne è valsa la pena lo stesso.' }),
  b('lisbona', 'l3', 'link', { titolo: 'Orari del treno Lisbona–Sintra', url: 'https://www.cp.pt' }),
  b('lisbona', 'l4', 'testo', { testo: 'Cena in una tasca di quattro tavoli dove il proprietario sceglieva per noi. Abbiamo fatto finta di capire il portoghese tutta la sera.' }),
  b('lisbona', 'l4', 'foto', { foto: [F.bairro], didascalia: 'Il vicolo sotto casa, alle due di notte' }),
  b('lisbona', 'l4', 'frase', { testo: 'Non voglio fare la valigia.', autore: 'tu, alle due di notte' }),
  b('copenaghen', 'c1', 'testo', { testo: 'Noleggiate due bici e perse dopo dieci minuti. Ritrovate la strada grazie a un cinnamon roll. (Inventato.)' }),
  b('copenaghen', 'c1', 'foto', { foto: [F.cph], didascalia: 'Il palazzo dal ponte di marmo' }),
  b('val-dorcia', 'o1', 'testo', { testo: 'Il nostro primo viaggio insieme: la macchina senza aria condizionata e i finestrini sempre giù. (Inventato.)' }),
  b('val-dorcia', 'o1', 'luogo', { nome: 'Cappella della Madonna di Vitaleta', nota: "L'abbiamo cercata per un'ora", lat: 43.0656, lng: 11.6378 }),
];

export const rullino = [F.lisbona, F.belem, F.pasteis, F.pena, F.bairro, F.alfama, F.venezia]
  .map((foto, i) => ({ id: `r${i}`, viaggio: 'lisbona', foto, creato: i }));

export const storia = [
  { id: 's1', data: '2021-10-01', soloMese: true, titolo: 'Il primo messaggio', testo: 'Una risposta a una storia, poi tre ore di chat. (Inventato.)' },
  { id: 's2', data: '2021-11-13', titolo: 'Il primo appuntamento', testo: 'Un caffè che è diventato una cena.', foto: F.pienza },
  { id: 's3', data: '2023-06-02', titolo: 'Il primo viaggio', testo: "Val d'Orcia, tre giorni e mille cipressi." },
  { id: 's4', data: '2025-12-19', titolo: 'Venezia in giornata', testo: 'Treno alle sei, ritorno a mezzanotte, nessun rimpianto.', foto: F.venezia },
];

let m = 0;
const v = (lista, testo, fatto = false) => ({ id: `v${++m}`, lista, testo, fatto, creato: m });
export const voci = [
  v('dove', "Vedere l'aurora in Norvegia"),
  v('dove', 'Parigi in primavera'),
  v('dove', 'Una notte in rifugio sulle Dolomiti'),
  v('dove', 'Mercatini di Natale a Vienna', true),
  v('cucinare', 'Ramen da zero'),
  v('cucinare', 'Tiramisù della nonna', true),
  v('cucinare', 'Pizza in teglia'),
  v('fare', 'Picnic al tramonto'),
  v('fare', 'Un corso di ceramica'),
  v('fare', 'Una maratona di film sotto la coperta', true),
];

// Lettere a tempo (inventate): una da aprire oggi, una ancora sigillata, una scritta da "te".
// Le date sono calcolate da oggi, così l'anteprima mostra sempre tutti e tre i casi.
export const membri = { demo: { nome: 'Vi' }, my: { nome: 'My' } };
const giorno = (n) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
const isoDi = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const prossimo = (mese, g) => { const o = giorno(0); const d = new Date(o.getFullYear(), mese, g); if (d <= o) d.setFullYear(d.getFullYear() + 1); return d; };
const L = [
  { id: 'l1', autore: 'my', quando: giorno(0), busta: 'Per una domenica qualunque', creato: Date.now() - 41 * 864e5,
    testo: "Amore mio,\n\nti scrivo questa lettera un mese prima che tu la legga. Non c'è un motivo preciso: volevo solo che, in un giorno qualunque, ti arrivasse una cosa bella.\n\nGrazie per i caffè portati a letto, per le mappe che leggi al contrario e per come ridi quando sbagliamo strada.\n\n(Lettera inventata, serve solo a vedere come appare.)" },
  { id: 'l2', autore: 'my', quando: prossimo(0, 1), busta: 'Per il primo giorno dell’anno', creato: Date.now() - 3 * 864e5,
    testo: 'Questa si apre solo a Capodanno. (Inventata.)' },
  { id: 'l3', autore: 'demo', quando: prossimo(1, 14), busta: 'Apri a San Valentino', creato: Date.now() - 864e5,
    testo: 'Una lettera scritta da te: tu puoi rileggerla e modificarla finché non si apre. (Inventata.)' },
];
export const lettere = L.map(({ id, autore, quando, busta, creato }) => ({ id, autore, apre: isoDi(quando), busta, creato, aperta: null }));
export const lettere_testi = Object.fromEntries(L.map(({ id, autore, quando, testo }) => [id, { autore, apreIl: quando, testo }]));
