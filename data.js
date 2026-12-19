// CONTENUTI DIMOSTRATIVI, TUTTI INVENTATI.
// Servono solo a vedere come appare l'app: verranno sostituiti dai vostri ricordi veri.

const img = (seed, w = 1000, h = 1250) => `https://picsum.photos/seed/${seed}/${w}/${h}`;
// Foto libere da Wikimedia Commons, usate solo come esempio
const wk = (path, name, w = 1280) => `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${name}/${w}px-${name}`;

export const unAnnoFa = { foto: wk('4/4f', 'Venezia_aerial_view.jpg', 1280), testo: 'Venezia in giornata: treno alle sei, ritorno a mezzanotte, nessun rimpianto. (Inventato.)' };

export const inizio = '2021-10-09'; // data inventata

export const viaggi = [
  {
    id: 'lisbona',
    citta: 'Lisbona',
    paese: 'Portogallo',
    quando: 'Aprile 2025',
    periodo: '18–22 aprile 2025',
    dal: '2025-04-18',
    al: '2025-04-22',
    accento: '#c8643b',
    copertina: wk('0/07', 'Lisbon_alfalma.jpg', 1280),
    sottotitolo: 'Salite infinite, tram gialli e pastéis ancora caldi.',
    rullino: 36,
    giorni: [
      {
        titolo: 'Arrivo ad Alfama',
        data: 'Venerdì 18 aprile',
        blocchi: [
          { tipo: 'testo', testo: "Atterrati con un'ora di ritardo e già stanchi, ma è bastato salire fino all'appartamento per dimenticarlo: finestre azzurre, panni stesi, qualcuno che cantava fado due piani sotto. (Ricordo inventato, serve solo a vedere come appare un testo lungo.)" },
          { tipo: 'foto', src: wk('4/41', 'Lisbon_%2836831596786%29_%28cropped%29.jpg', 1280), didascalia: "I tetti visti dall'appartamento" },
          { tipo: 'luogo', nome: 'Miradouro de Santa Luzia', nota: 'Il primo tramonto, seduti sul muretto', lat: 38.7116, lng: -9.1301 },
          { tipo: 'frase', testo: 'Qui ci torniamo. Promesso.', autore: 'lei, al primo tramonto' },
        ],
      },
      {
        titolo: 'Belém e i pastéis',
        data: 'Sabato 19 aprile',
        blocchi: [
          { tipo: 'testo', testo: 'Il tram 28 pieno come un uovo, poi a piedi lungo il fiume fino alla torre di Belém. E lì, la pasticceria.' },
          { tipo: 'coppia', didascalia: 'La torre e il bottino', foto: [wk('6/65', 'Torre_Bel%C3%A9m_April_2009-4a.jpg', 960), wk('0/0c', 'Pasteis_de_Belem.jpg', 960)] },
          { tipo: 'biglietto', titolo: 'Tram 28', dettaglio: 'Martim Moniz → Prazeres', prezzo: '3,10 €' },
          { tipo: 'luogo', nome: 'Pastéis de Belém', nota: 'Sei pastéis in due. Poi altri quattro.', lat: 38.6975, lng: -9.2033 },
        ],
      },
      {
        titolo: 'Sintra nella nebbia',
        data: 'Domenica 20 aprile',
        blocchi: [
          { tipo: 'foto', src: wk('3/3e', 'Sintra_-_Palacio_da_Pena_%2820332995770%29.jpg', 1280), didascalia: 'Il palazzo, quando la nebbia si è aperta per dieci secondi', verticale: true },
          { tipo: 'testo', testo: 'Partiti presto per evitare la folla, arrivati insieme a tutta la folla. Ne è valsa la pena lo stesso.' },
          { tipo: 'link', titolo: 'Orari del treno Lisbona–Sintra', url: 'https://www.cp.pt' },
        ],
      },
      {
        titolo: "L'ultima sera",
        data: 'Martedì 22 aprile',
        blocchi: [
          { tipo: 'testo', testo: 'Cena in una tasca di quattro tavoli dove il proprietario sceglieva per noi. Abbiamo fatto finta di capire il portoghese tutta la sera.' },
          { tipo: 'foto', src: wk('6/64', 'Lisboa-Entrada_no_Bairro_Alto-20140917.jpg', 1280), didascalia: 'Il vicolo sotto casa, alle due di notte' },
          { tipo: 'frase', testo: 'Non voglio fare la valigia.', autore: 'tu, alle due di notte' },
        ],
      },
    ],
  },
  {
    id: 'copenaghen',
    citta: 'Copenaghen',
    paese: 'Danimarca',
    quando: 'Agosto 2024',
    periodo: '9–12 agosto 2024',
    dal: '2024-08-09',
    al: '2024-08-12',
    accento: '#2f6f8f',
    copertina: wk('a/ad', 'The_Nyhavn_Canal_3.jpg', 1280),
    sottotitolo: 'Biciclette ovunque e il sole che non voleva tramontare.',
    rullino: 24,
    giorni: [
      {
        titolo: 'Nyhavn in bicicletta',
        data: 'Venerdì 9 agosto',
        blocchi: [
          { tipo: 'testo', testo: 'Noleggiate due bici e perse dopo dieci minuti. Ritrovate la strada grazie a un cinnamon roll. (Inventato.)' },
          { tipo: 'foto', src: wk('1/15', '2018_-_Christiansborg_from_the_Marble_Bridge.jpg', 1280), didascalia: 'Le case colorate sul canale' },
        ],
      },
    ],
  },
  {
    id: 'val-dorcia',
    citta: "Val d'Orcia",
    paese: 'Italia',
    quando: 'Giugno 2023',
    periodo: '2–4 giugno 2023',
    dal: '2023-06-02',
    al: '2023-06-04',
    accento: '#8a7a3c',
    copertina: wk('b/b3', 'I_cipressi_della_Val_D%27Orcia.jpg', 1280),
    sottotitolo: 'Strade bianche, cipressi e un pecorino indimenticabile.',
    rullino: 18,
    giorni: [
      {
        titolo: 'Il primo viaggio',
        data: 'Venerdì 2 giugno',
        blocchi: [
          { tipo: 'testo', testo: 'Il nostro primo viaggio insieme: la macchina senza aria condizionata e i finestrini sempre giù. (Inventato.)' },
          { tipo: 'luogo', nome: 'Cappella della Madonna di Vitaleta', nota: "L'abbiamo cercata per un'ora", lat: 43.0656, lng: 11.6378 },
        ],
      },
    ],
  },
];

export const storia = [
  { data: 'Ottobre 2021', titolo: 'Il primo messaggio', testo: 'Una risposta a una storia, poi tre ore di chat. (Inventato.)' },
  { data: 'Novembre 2021', titolo: 'Il primo appuntamento', testo: 'Un caffè che è diventato una cena.', foto: wk('e/ea', 'Pienza_italy.jpg', 1280) },
  { data: 'Giugno 2023', titolo: 'Il primo viaggio', testo: "Val d'Orcia, tre giorni e mille cipressi." },
];

export const insieme = [
  {
    titolo: 'Dove andare',
    colore: 'rosa',
    voci: [
      { t: "Vedere l'aurora in Norvegia" },
      { t: 'Parigi in primavera' },
      { t: 'Una notte in rifugio sulle Dolomiti' },
      { t: 'Mercatini di Natale a Vienna', fatto: true },
    ],
  },
  {
    titolo: 'Cosa cucinare',
    colore: 'tiffany',
    voci: [
      { t: 'Ramen da zero' },
      { t: 'Tiramisù della nonna', fatto: true },
      { t: 'Pizza in teglia' },
    ],
  },
  {
    titolo: 'Da fare insieme',
    colore: 'giallo',
    voci: [
      { t: 'Picnic al tramonto' },
      { t: 'Un corso di ceramica' },
      { t: 'Una maratona di film sotto la coperta', fatto: true },
    ],
  },
];
