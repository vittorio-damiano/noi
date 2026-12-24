# My&Vi · guida per gestire tutto da soli

Questa guida serve a gestire, modificare e salvare My&Vi senza dipendere da nessuno strumento in particolare.
Qui non ci sono password né dati personali: questo file è pubblico, insieme al resto del codice.

---

## 1. Dove sta ogni cosa

| Cosa | Dove | Come ci si entra |
|---|---|---|
| **L'app** | https://vittorio-damiano.github.io/noi/ | Da Safari: Condividi → *Aggiungi alla schermata Home* |
| **Il codice** | GitHub, repository `vittorio-damiano/noi` (copia anche sul Mac in `Desktop/siti/noi`) | github.com con l'account `vittorio-damiano` |
| **Ricordi, foto e accessi** | Firebase, progetto `myvi-d3096` | https://console.firebase.google.com con l'account Google di Vittorio |
| **Spesa e carta** | Google Cloud, fatturazione | https://console.cloud.google.com/billing (stesso account Google) |
| **Pagina del QR del compleanno** | repository `vittorio-damiano/buon-compleanno` | **Non rinominarla e non cancellarla**: il QR stampato punta lì |

Niente di tutto questo dipende da un assistente AI o da un servizio esterno a questi account.

---

## 2. Accesso all'app

- Possono entrare **solo due account**. Tutti gli altri vengono rifiutati, sia dal database sia dallo spazio foto.
- La registrazione libera è **chiusa**, quindi nessuno può crearsi un account da solo.

**Cambiare o recuperare la password:** nella schermata di accesso si scrive la propria email e si tocca *"Password dimenticata o da cambiare?"*. Arriva un'email con il link.

**Aggiungere (o sostituire) un account:**
1. Console Firebase → **Authentication → Users → Add user**. Si copia il suo **User UID**.
2. Si aggiunge quell'UID nell'elenco tra parentesi quadre di **entrambi** i file `firestore.rules` e `storage.rules`.
3. Si incolla il contenuto aggiornato in Firebase: **Firestore → Rules → Publish** e **Storage → Rules → Publish**.

Se qualcuno vede *"Questo account non fa parte di My&Vi"*, il suo UID non è nelle regole.

---

## 3. Spesa

- Il piano è **Blaze** (a consumo), necessario per le foto. Con l'uso di due persone resta nella soglia gratuita: le foto sono ridotte dall'app e ne stanno migliaia.
- C'è un **budget di avviso di 1 €/mese**: arriva un'email al 50%, 90% e 100%. **Non blocca la spesa**, avvisa soltanto. Al momento Google non offre il blocco automatico per database e foto.

**Dove si fa cosa:**
- **Vedere quanto si spende:** console.cloud.google.com/billing → *Overview* oppure *Reports*.
- **Cambiare il budget:** console.cloud.google.com/billing → *Budgets & caps* → aprire il budget → *Amount*.
- **Cambiare la carta:** console.cloud.google.com/billing → *Payment method*, oppure pay.google.com.
- **Fermare tutto:** console Firebase → ⚙️ *Usage and billing* → tornare al piano gratuito (Spark). Le foto smettono di funzionare, i testi restano.
- **Caso estremo (account persi):** si blocca o si sostituisce la carta in banca. Google non può più addebitare e il progetto si ferma da solo.

> Conservate **fuori da questo file** (nel Portachiavi o in una nota privata): l'email dell'account Google, l'ID dell'account di fatturazione e l'ID del profilo pagamenti. Servono se un giorno bisogna chiedere aiuto all'assistenza di Google.

---

## 4. Copia di sicurezza dei ricordi

In app: **Impostazioni (ingranaggio) → "Scarica una copia di tutto"** → *Salva la copia* → su iPhone *Salva su File*.

Il file ZIP contiene:
- `apri-qui.html`: tutti i ricordi in una pagina che **si apre senza internet**, con qualsiasi browser;
- `foto/`: tutte le foto in alta qualità;
- `dati.json`: tutti i testi, in un formato reimportabile da un programmatore;
- `LEGGIMI.txt`.

Perché la copia contenga le foto, lo spazio foto di Firebase deve permettere all'app di scaricarle (impostazione "CORS", fatta il 24/12/2026 per `https://vittorio-damiano.github.io`). Se un giorno il sito cambia indirizzo va rifatta da Cloud Shell con il nuovo indirizzo.

Consiglio: fatene una **dopo ogni viaggio** e tenetela anche fuori dal telefono (iCloud Drive, Mac, chiavetta). Se l'ultima copia ha più di due mesi, l'app lo ricorda in Home.

---

## 5. Modificare l'app

È un sito normale in **HTML, CSS e JavaScript**: non servono programmi da installare né passaggi di compilazione.

| File | Cosa contiene |
|---|---|
| `index.html` | Struttura della pagina, barra in basso, versione dei file |
| `styles.css` | Tutto l'aspetto: colori delle sezioni (in alto nel file), caratteri, animazioni |
| `app.js` | Le schermate (Noi, Viaggi, Insieme, Storia, Lettere), i moduli, le transizioni |
| `store.js` | Collegamento a Firebase (oppure ai dati dimostrativi) |
| `photos.js` | Riduzione e caricamento delle foto |
| `taglio.js`, `taglio-lavoro.js` | Il nome del viaggio che passa dietro di voi: trova le persone nella copertina e sceglie l'altezza del nome. Lo strumento (MODNet, circa 28 MB) si scarica da internet solo la prima volta che si sceglie una copertina; la foto resta sul telefono |
| `giro.js` | Il giro guidato della prima volta: i testi, gli esempi e i passi |
| `canzone.js` | La canzone di un viaggio: ricerca nel catalogo di Apple (gratis, senza account) e ascolto dei 30 secondi |
| `backup.js` | Copia di sicurezza (ZIP e pagina offline) |
| `firebase-config.js` | Indirizzi del progetto Firebase. **Non sono segreti.** Se lo si imposta a `null`, l'app torna ai contenuti inventati di `data.js` |
| `firestore.rules`, `storage.rules` | Regole di sicurezza: copia di quelle pubblicate su Firebase. **Cambiare il file non basta**: va incollato e pubblicato anche in Firebase (Firestore → Rules → Publish) |
| `icons/` | Icone dell'app. Per cambiarle si sostituiscono i PNG mantenendo gli stessi nomi e le stesse misure |

**Pubblicare una modifica:**
1. Si modifica il file, anche direttamente da github.com: icona della matita → *Commit changes*.
2. In `index.html` si **aumenta il numero di versione** `?v=…` in tutti i punti in cui compare (stesso numero ovunque). Così gli iPhone scaricano subito la versione nuova invece di quella in memoria.
3. Dopo circa un minuto il sito è aggiornato (GitHub Pages pubblica da solo il ramo `main`).
4. Prima di pubblicare, controllare che **nessun file sia vuoto**: quello che va su `main` va online subito.

**Provare in locale sul Mac**, dalla cartella del progetto:
```
python3 -m http.server 5190 --bind 127.0.0.1
```
poi aprire http://localhost:5190.

### Come sono organizzati i dati (per chi programma)

Firestore, collezioni:
- `viaggi`: città, paese, date `dal`/`al`, frase, copertina, colore, giornate (`giorni: [{id, titolo, data}]`). Se nella copertina ci siete voi, `copertina.dietro` contiene il vostro ritaglio, l'altezza del nome (`y`) e quanto scende la foto per fargli posto (`giu`), in parti dell'altezza della foto. È `null` se l'avete spento o se nella foto non c'è nessuno;
- `viaggi` → `canzone`: la canzone del viaggio (`id` nel catalogo Apple, `titolo`, `artista`, `mini` e `copertina` del disco, `anteprima` = i 30 secondi, `link` = Apple Music). La musica non è salvata qui: serve la rete. Se l'indirizzo dell'anteprima cambia, l'app chiede da sola quello nuovo;
- `blocchi`: i ricordi dentro un viaggio (`viaggio`, `giorno`, `tipo`: testo, foto, luogo, frase, biglietto o link, `ordine`);
- `rullino`: foto sciolte di un viaggio;
- `storia`: momenti della cronologia;
- `liste`: le liste di Insieme (nome, colore, ordine); finché non se ne crea una, l'app usa le tre di partenza (dove, cucinare, fare);
- `voci`: le cose dentro le liste (`lista` = id della lista, `fatto`);
- `config/coppia`: data di inizio e le foto fisse dell'app, uguali per tutti e due e non modificabili dalle Impostazioni: `figura` (voi due sopra la scheda dei giorni insieme), `continua` (voi due in fondo alla Storia), `facce` (i visi nei coriandoli e nei fuochi d'artificio), `tendina` (la scorta di foto della tendina: non mettere qui foto già usate altrove) e `scatti` (gli id degli scatti dell'apertura);
- `scatti`: le foto dell'apertura, una per documento (`foto`, quadrata, dentro il documento). Ogni telefono se ne tiene una copia (`localStorage`, voce `scatti`), così l'apertura parte subito: si vede dalla seconda volta che si apre l'app. Per cambiarle servono documenti con id nuovi, elencati in `config/coppia.scatti`;
- `config/membri`: per ciascuno nome, data dell'ultima copia e `figura` (la persona ritagliata che l'altra vede in Home dietro la busta e quando apre una sua lettera), anche questa fissa;
- `config/membri` → `giro`: chi ha `da-fare` vede il giro guidato alla prossima apertura dalla Home del telefono (non in Safari); alla fine, o se lo salta, ci va la data e non torna più. Per rivederlo senza segnare niente: indirizzo dell'app con `?giro` in fondo;
- `esempi/foto`: le copertine di esempio del giro (`helsinki`, `vienna`, `como`) e, se c'è, `lettera` (il testo della lettera che si apre durante il giro) e `figura` (la foto ritagliata solo per quella lettera). Gli esempi si vedono solo sul telefono di chi fa il giro: non si mescolano mai ai ricordi veri e nessuna modifica fatta durante il giro viene salvata;
- `esempi/voce`: la lettera del giro letta ad alta voce (`audio`, dentro il documento, sotto i 700 KB). Parte quando la lettera si apre; se manca, si legge e basta;
- `lettere`: la busta di ogni lettera a tempo (`apre` = giorno in cui si apre, `busta` = scritta sulla busta, `autore`, `aperta` = quando l'altra persona l'ha aperta). La vedono entrambi;
- `lettere_testi`: il testo di ogni lettera (stesso id della busta), con `apreIl` = mezzanotte del giorno scelto. Non si elenca: l'app lo legge una lettera alla volta, e le regole lo lasciano leggere all'altra persona solo da `apreIl` in poi (chi l'ha scritta può sempre rileggerla).

Storage: le foto stanno in `viaggi/…`, `rullino/…` e `storia/…`, in due versioni: grande (2048 px) e piccola (`_s`, 640 px). Le figure ritagliate stanno in `figure/…`, in una versione sola.

---

## 6. Se qualcosa non va

| Problema | Cosa fare |
|---|---|
| Non riesco a entrare | *"Password dimenticata o da cambiare?"* nella schermata di accesso |
| *"Questo account non fa parte di My&Vi"* | Aggiungere il suo UID nelle regole (sezione 2) |
| Le foto non si caricano | Controllare in Firebase → Storage che la fatturazione sia attiva e che le regole siano pubblicate |
| Sull'iPhone vedo la versione vecchia | Chiudere l'app dal multitasking e riaprirla. Chi modifica: ricordarsi di aumentare `?v=` |
| Il sito non si apre | Controllare su githubstatus.com. I ricordi restano comunque in Firebase e nelle copie di sicurezza |
| Arriva l'email del budget | Guardare su console.cloud.google.com/billing → *Reports* quale servizio consuma |
| Una lettera si legge prima del giorno scelto | Le regole aggiornate non sono state pubblicate: incollare `firestore.rules` in Firebase → Firestore → Rules → *Publish* |
| Una lettera dice *"ancora qualche istante"* | L'orologio del telefono è avanti rispetto a quello di Google: si apre da sola dopo pochi minuti |

---

## 7. Account da proteggere

- **Account Google** (Firebase e fatturazione): tenere aggiornati telefono ed email di recupero.
- **Account GitHub** (codice e sito): attivare la verifica in due passaggi e salvare i codici di recupero.
- **Secondo amministratore**: console Firebase → ⚙️ *Users and permissions* → aggiungere un secondo account Google come proprietario. Così, se un account si blocca, l'altro può ancora gestire tutto.
