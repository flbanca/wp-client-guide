# WordPress Client Guide

Una skill per Claude Code che prepara il manuale d'uso del sito per i clienti: un PDF con gli screenshot del loro pannello WordPress e un numero su ogni punto da cliccare.

[English version](README.en.md)

Dopo la consegna di un sito arrivano sempre le stesse domande: come si cambia l'orario, dov'è il footer, come si aggiunge una foto alla galleria. Questa skill scrive le risposte in una guida fatta sul sito di quel cliente, con le sue pagine e i suoi campi.

![Alcune pagine di una guida generata](docs/images/anteprima-pagine.jpg)

Un esempio completo è in [examples/fiori-aurora](examples/fiori-aurora/Guida-Fiori-Aurora.pdf): la guida per un negozio di fiori inventato, su un WordPress appena installato.

L'ho provata su quattro siti: un tema a blocchi con blocchi personalizzati, un tema classico con ACF, un sito con Elementor e WPML, e il WordPress di esempio.

## In breve

1. Installa la skill in Claude Code con i due comandi della sezione [Installazione](#installazione).
2. Crea sul sito un account temporaneo e salva la sua password nel file `.guide-password`, nella cartella del progetto.
3. Apri Claude Code in quella cartella e chiedi la guida, indicando l'indirizzo del sito e il nome dell'account.

Il PDF arriva nella stessa cartella. I dettagli di ogni passo sono più sotto.

## Come funziona

1. Controlla che ci siano Node e Chrome, che il sito risponda e che l'accesso funzioni. Se manca qualcosa lo dice prima di cominciare.
2. Entra nel pannello con l'account che le dai e guarda cosa può modificare quel ruolo: pagine, blocchi, campi ACF, riquadri personalizzati, moduli di Elementor, tipi di contenuto, pagine di opzioni, header e footer. Un editor non vede il menu Aspetto, quindi nella sua guida quel capitolo non c'è.
3. Se nel progetto c'è il codice del tema, lo legge per capire cosa fanno i campi. In una prova ha trovato un campo della home che il tema non usava più. Lo slider dipendeva da un interruttore nelle schede dei progetti, e nella guida è finito quello.
4. Fa gli screenshot con Chrome senza finestra, mette un numero su ogni punto da cliccare, nasconde gli avvisi del pannello e sfoca i dati personali.
5. Scrive la guida nella lingua del cliente e la impagina in A4, con il suo logo e una palette ricavata dal colore del brand. Un capitolo spiega come rimediare a una modifica sbagliata, con i soli rimedi che esistono su quel sito: revisioni, cestino, e cosa invece non si recupera.

Durante il lavoro non salva contenuti sul sito.

![Uno screenshot con i punti numerati](docs/images/screenshot-annotato.jpg)

## Cosa serve

| Requisito | Note |
| --- | --- |
| [Claude Code](https://claude.com/claude-code) | Sul tuo computer: terminale, app desktop o estensione per l'editor. Se non lo hai ancora, si scarica da quella pagina e richiede un account Claude. Nella chat di Claude.ai non funziona, perché la skill deve aprire un browser e raggiungere il tuo sito. |
| [Node.js](https://nodejs.org) 22 o successivo | Lo usano gli script. Si scarica dal sito e si installa come un normale programma. Non c'è niente da installare con npm. |
| Chrome, Chromium o Edge | Vengono trovati da soli. Per un altro browser Chromium imposta `CHROME_PATH`. |
| Un sito WordPress raggiungibile dal tuo computer | In locale, in staging oppure online. WordPress 6 o successivo. |
| Un account con cui entrare | Meglio uno temporaneo, con lo stesso ruolo del cliente. |
| Il codice del tema (facoltativo) | Serve per il punto 3 qui sopra. |
| macOS (facoltativo) | Per le anteprime con cui Claude controlla l'impaginazione. Su Windows e Linux si può installare `poppler`, oppure aprire il PDF. |

## Installazione

In Claude Code:

```text
/plugin marketplace add flbanca/wp-client-guide
/plugin install wp-client-guide@flbanca
```

Dal terminale i comandi sono gli stessi, preceduti da `claude`:

```bash
claude plugin marketplace add flbanca/wp-client-guide
claude plugin install wp-client-guide@flbanca
```

Per aggiornare si usa `claude plugin marketplace update flbanca` e poi `claude plugin update wp-client-guide@flbanca`. Per toglierla, `claude plugin uninstall wp-client-guide@flbanca`.

<details>
<summary>Installazione a mano</summary>

```bash
git clone https://github.com/flbanca/wp-client-guide.git
mkdir -p ~/.claude/skills
cp -r wp-client-guide/plugins/wp-client-guide/skills/wp-client-guide ~/.claude/skills/
```

Poi riavvia Claude Code. Per usarla in un solo progetto, copia la cartella in `.claude/skills/` dentro il progetto.
</details>

## Uso

### 1. Crea un account temporaneo

Nel pannello WordPress vai su Utenti → Aggiungi utente. Se puoi, fallo su una copia di staging o locale.

- Dagli lo stesso ruolo del cliente, di solito Editore o Amministratore. Gli screenshot mostrano quello che vede quel ruolo.
- Come nome visualizzato scegli il nome del cliente o una parola neutra. Compare nella barra in alto di ogni screenshot.
- Nel profilo imposta la lingua del cliente, così le voci del pannello sono quelle che conosce.
- Non attivare l'autenticazione a due fattori e non usare un accesso con captcha: lo script non li supera.

Poi salva la password in un file di nome `.guide-password`, nella cartella dove lavorerai. Il modo più semplice è crearlo con il tuo editor: una sola riga con la password, nient'altro.

Se preferisci che la password non compaia sullo schermo e che il file sia leggibile solo da te, usa il terminale. Su macOS e Linux:

```bash
umask 077
printf "Password: "; stty -echo; IFS= read -r pw; stty echo; echo
printf '%s' "$pw" > .guide-password; unset pw
```

Su Windows, in PowerShell:

```powershell
$pw = Read-Host "Password" -AsSecureString
[IO.File]::WriteAllText("$PWD\.guide-password", [Net.NetworkCredential]::new("", $pw).Password)
```

Gli script leggono il file da soli, e la skill dice a Claude di non aprirlo. Non va messo nel repository: è già nel `.gitignore`.

### 2. Chiedi la guida a Claude

Apri Claude Code nella cartella del progetto, se possibile quella con il codice del tema, e scrivi la richiesta come ti viene. Per esempio:

> Prepara una guida per la mia cliente Giulia su come aggiornare il suo sito. Il sito è https://staging.example.com, usa l'account `guida-giulia` con la password in `.guide-password`. Mi chiede sempre come cambiare l'orario e le foto della galleria. Il colore del brand è #3f7d58 e il logo è nella cartella del tema. Scrivila in italiano.

Claude fa il controllo iniziale, esplora il pannello e ti propone i capitoli. Poi fa gli screenshot e li guarda uno per uno, scrive la guida, genera il PDF e ne controlla le pagine. Alla fine ti dice cosa ha dato per scontato e cosa non è riuscito a verificare.

Su un sito semplice servono 10 o 20 minuti. Su un pannello lento, con molti tipi di contenuto, la sola esplorazione può prenderne una decina.

### 3. Alla fine

Prima di mandare la guida, falla provare: chiedi al cliente di fare una o due modifiche seguendo solo il PDF, senza aiuto, e segnati dove si ferma. I passaggi che sembrano ovvi a chi ha costruito il sito sono spesso quelli che mancano. Con quegli appunti Claude corregge la guida in pochi minuti.

Cancella l'account temporaneo e il file `.guide-password`. Tieni nel progetto `shots.mjs` e `guide.html`: quando il sito cambia puoi chiedere a Claude di rifare gli screenshot e aggiornare la guida.

## Personalizzazione

La guida prende dal cliente il logo e un colore. Impaginazione, font e icone restano uguali per tutti, in stile Material Design 3.

La lingua è quella che chiedi. Gli screenshot seguono la lingua impostata nel profilo dell'account.

Il tema grafico è in `assets/themes/material/`. Se vuoi il tuo, copia la cartella, modifica `guide.css` e di' a Claude di usare quella.

## Contenuto del repository

```text
plugins/wp-client-guide/skills/wp-client-guide/
├── SKILL.md                 le istruzioni che Claude segue
├── scripts/
│   ├── doctor.mjs           controllo iniziale
│   ├── inventory.mjs        esplora il pannello e scrive inventory.md
│   ├── capture.mjs          screenshot con i punti numerati
│   ├── theme.mjs            palette dal colore del brand
│   ├── build-pdf.mjs        da HTML a PDF A4
│   └── preview-pages.swift  anteprime delle pagine (macOS)
├── assets/                  modello della guida, tema, font, icone
├── references/              ricette per gli screenshot e regole di scrittura
└── examples/                gli esempi
```

Gli script si possono lanciare anche a mano. Per esempio:

```bash
node scripts/doctor.mjs --url https://staging.example.com --user guida-giulia --password-file .guide-password
```

## Privacy e sicurezza

### Sul tuo computer

Gli script si collegano solo al tuo sito WordPress. Font e icone sono nel repository e Chrome parte con aggiornamenti, sincronizzazione e telemetria disattivati.

La password resta nel file. Non viene scritta nei file di configurazione né passata nei comandi.

Chrome viene comandato attraverso un canale privato e usa un profilo temporaneo, cancellato a fine lavoro.

### Sul sito

I contenuti non vengono modificati. Le schermate "Aggiungi nuovo" non vengono aperte, perché WordPress crea una bozza appena si caricano. Il salvataggio automatico è disattivato su ogni schermata e a fine lavoro lo script esce dal sito.

Restano due tracce legate all'account temporaneo: le preferenze dell'editor e, per qualche minuto, il blocco "in modifica" sui contenuti aperti. Cancellando l'account spariscono.

La password viene inviata solo al modulo di accesso che sta sull'indirizzo del sito. Se il sito è in `http://` e non è locale, lo script si rifiuta di inviarla.

### Cosa resta da fare a te

- Guarda il PDF prima di mandarlo. Gli screenshot mostrano quello che c'è nel pannello: messaggi e dati dei clienti vengono sfocati, ma cosa è riservato lo sai tu.
- Non mettere nel repository la cartella `inventory/` creata dalla skill. Può contenere nomi di persone.
- `shots.mjs` è codice che gira sul tuo computer e dentro il pannello già autenticato. Se ne ricevi uno da altri, leggilo prima di eseguirlo.

Per segnalare un problema di sicurezza in privato c'è [SECURITY.md](SECURITY.md).

## Limiti

- Gli accessi con captcha, autenticazione a due fattori o indirizzo di login personalizzato non sono automatizzabili. Serve un account che non li usa. Su un sito locale con WP-CLI si può usare un cookie di accesso, come spiegato in `references/shots.md`.
- Elementor è supportato ed è stato provato su un solo sito. Divi, WPBakery, Bricks e gli altri page builder vengono riconosciuti, ma gli screenshot vanno impostati a mano.
- È stata provata su macOS. Su Windows e Linux dovrebbe funzionare, ma non l'ho ancora verificato.

Se la provi su un sito dove fa fatica, [apri una segnalazione](https://github.com/flbanca/wp-client-guide/issues).

## Licenza

[MIT](LICENSE), Francesca Labanca. Font, icone e libreria dei colori hanno licenze proprie, elencate in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Il progetto non è collegato a Google, Automattic o alla WordPress Foundation.
