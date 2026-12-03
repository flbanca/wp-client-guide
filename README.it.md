# WordPress Client Guide

**Una skill per Claude Code che scrive per i tuoi clienti il manuale "come aggiornare il sito", con screenshot veri e annotati del *loro* pannello WordPress.**

🇬🇧 [Read in English](README.md)

Consegni il sito e dopo una settimana il cliente ti chiede come si cambia l'orario, dov'è il footer, perché il grassetto non c'è più. Questa skill trasforma tutto questo in un PDF breve e chiaro: un capitolo per ogni cosa che il cliente fa davvero, passaggi numerati e uno screenshot del suo pannello dove gli stessi numeri indicano esattamente dove cliccare.

![Pagine di una guida generata](docs/images/preview-pages.jpg)

Esempio: [Aurora-Flowers-guide.pdf](examples/aurora-flowers/Aurora-Flowers-guide.pdf), una guida di 11 pagine per un negozio di fiori inventato, su un WordPress standard.

---

## Cosa fa

1. **Controlla che sia tutto pronto.** Node, Chrome, il sito, l'accesso: se manca qualcosa lo dice in chiaro prima di iniziare.
2. **Esplora il pannello da sola.** Entra con l'account che le dai e ricostruisce cosa il cliente può davvero modificare: le pagine e i blocchi che usano, i blocchi personalizzati con i loro campi, i campi ACF (sezioni, righe ripetibili, contenuti flessibili), i riquadri personalizzati, le pagine costruite con Elementor e i loro widget, le pagine di opzioni del tema, i tipi di contenuto personalizzati, header e footer. Vede solo quello che vede *quel ruolo*, quindi la guida non descrive mai un menu che il cliente non ha.
3. **Legge il codice del tema, se ce l'hai.** Verifica quello che il pannello non dice: un campo che i template non usano, un interruttore che accende un banner, un testo scritto nel tema e non modificabile. *In un test reale ha scoperto un campo della home che non faceva niente e ha indirizzato il cliente all'interruttore che governa davvero lo slider.*
4. **Fa gli screenshot.** Apre ogni schermata in una finestra di Chrome invisibile, disegna riquadri numerati su cosa cliccare, nasconde gli avvisi del pannello, sfoca i dati personali e controlla ogni immagine.
5. **Scrive e impagina la guida.** Uno stile pulito Material Design 3 con il logo del cliente e una palette generata dal colore del suo brand, nella lingua del cliente. Il risultato è un PDF A4 pronto da inviare o stampare.

Non salva mai nulla sul sito: apre gli editor, aggiunge elementi di prova non salvati per mostrare un passaggio, e prosegue.

![Uno screenshot annotato](docs/images/annotated-screenshot.jpg)

## Cosa serve

| Serve | Note |
| --- | --- |
| [Claude Code](https://claude.com/claude-code) | Da terminale, app desktop o estensione per l'editor, sul tuo computer. La skill usa un browser e si collega al tuo sito, quindi non funziona nella chat di Claude.ai. |
| [Node.js](https://nodejs.org) 22 o più recente | Lo usano gli script. Non c'è niente da installare con `npm`. |
| Google Chrome o un altro browser Chromium | Chrome, Chromium ed Edge vengono trovati da soli; per altri imposta `CHROME_PATH` con il percorso del browser. |
| Un sito WordPress raggiungibile dal tuo computer | In locale (Local, MAMP, Docker, wp-env…), staging o online. WordPress 6.x o più recente. Testata su temi a blocchi, temi classici, ACF, riquadri personalizzati ed Elementor. |
| Un account per entrare | Meglio: un **account temporaneo con lo stesso ruolo del cliente**, da cancellare a guida finita (vedi sotto). |
| *Facoltativo:* il codice del tema | Una cartella locale o un repository. Rende la guida più precisa (punto 3 qui sopra). |
| *Facoltativo:* macOS | Per le anteprime delle pagine che Claude usa per controllare l'impaginazione. Su Windows e Linux installa `poppler` (`pdftoppm`) oppure controlla aprendo il PDF. |

## Installazione

In Claude Code aggiungi il marketplace e installa il plugin:

```text
/plugin marketplace add flbanca/wp-client-guide
/plugin install wp-client-guide@flbanca
```

Oppure dal terminale:

```bash
claude plugin marketplace add flbanca/wp-client-guide
claude plugin install wp-client-guide@flbanca
```

Per aggiornare: `claude plugin marketplace update flbanca` e poi `claude plugin update wp-client-guide@flbanca`. Per rimuoverla: `claude plugin uninstall wp-client-guide@flbanca`.

<details>
<summary>Installazione manuale (senza il sistema dei plugin)</summary>

Copia la cartella della skill tra le tue skill personali:

```bash
git clone https://github.com/flbanca/wp-client-guide.git
mkdir -p ~/.claude/skills
cp -r wp-client-guide/plugins/wp-client-guide/skills/wp-client-guide ~/.claude/skills/
```

Riavvia Claude Code. Per installarla in un solo progetto, copiala invece in `.claude/skills/` dentro quel progetto.
</details>

## Come si usa

### 1. Crea un account temporaneo per la guida

Nel pannello WordPress del cliente (meglio su staging o su una copia locale): **Utenti → Aggiungi utente**.

- **Ruolo:** lo stesso del cliente (spesso *Editore* o *Amministratore*). Gli screenshot mostreranno esattamente quello che vede quel ruolo.
- **Nome visualizzato:** qualcosa di neutro, per esempio il nome del cliente: compare nella barra in alto in ogni screenshot.
- **Lingua** (nel profilo dell'utente): quella del cliente, così gli screenshot mostrano le voci che conosce.
- Niente autenticazione a due fattori né captcha di accesso su questo account: non si possono automatizzare.

Poi salva la sua password in un file leggibile solo da te, nella cartella in cui lavorerai. Su macOS o Linux:

```bash
umask 077
printf "Password: "; stty -echo; IFS= read -r pw; stty echo; echo
printf '%s' "$pw" > .guide-password; unset pw
```

La skill dice a Claude di non leggere né mostrare mai questo file: lo usano direttamente gli script. Non committarlo (è già nel `.gitignore`).

### 2. Chiedi a Claude

Apri Claude Code nel progetto (meglio quello con il codice del tema) e chiedi con parole tue. Per esempio:

> Prepara una guida per la mia cliente Giulia su come aggiornare il suo sito. Il sito è https://staging.example.com, usa l'account `guida-giulia` con la password in `.guide-password`. Mi chiede sempre come cambiare l'orario e le foto della galleria. Il colore del brand è #3f7d58 e il logo è nella cartella del tema. Scrivila in italiano.

Claude:

1. esegue il controllo iniziale e ti dice se manca qualcosa;
2. esplora il pannello e propone i capitoli;
3. fa gli screenshot e li guarda uno per uno;
4. scrive la guida, genera il PDF e ne controlla le pagine;
5. ti dice cosa copre, cosa ha dato per scontato e cosa non è riuscito a verificare.

Per un sito tipico Claude impiega circa 10–20 minuti, a seconda soprattutto di quanto è veloce il pannello del tuo sito.

### 3. Fai pulizia

Cancella l'account temporaneo e il file `.guide-password`. Conserva nel progetto i file `shots.mjs` e `guide.html` generati: alla prossima modifica del sito chiedi a Claude di rieseguirli e la guida si aggiorna.

## Personalizzare

- **Brand:** il logo del cliente e un colore. Tutto il resto (impaginazione, font, icone) resta uguale per ogni cliente, così la guida si legge come un vero manuale.
- **Lingua:** quella che chiedi. Gli screenshot seguono la lingua del profilo dell'account.
- **Il tuo stile:** il tema Material sta in `assets/themes/material/`. Copialo, modifica `guide.css` e chiedi a Claude di usare il tuo tema.

## Cosa c'è dentro

```text
plugins/wp-client-guide/skills/wp-client-guide/
├── SKILL.md                 come Claude svolge tutto il processo
├── scripts/
│   ├── doctor.mjs           controllo iniziale
│   ├── inventory.mjs        esplora il pannello e scrive inventory.md
│   ├── capture.mjs          screenshot annotati da un elenco
│   ├── theme.mjs            palette Material 3 dal colore del brand
│   ├── build-pdf.mjs        HTML → PDF A4 con numeri di pagina
│   └── preview-pages.swift  anteprime delle pagine (macOS)
├── assets/                  modello della guida, tema Material, font, icone
├── references/              ricette per gli screenshot e regole di scrittura
└── examples/aurora-flowers/ un esempio completo
```

Puoi anche usare gli script da sola, per esempio `node scripts/doctor.mjs --url https://staging.example.com --user guida-giulia --password-file .guide-password`.

## Privacy e sicurezza

**Cosa resta sul tuo computer**

- Tutto gira in locale. Gli script si collegano solo al tuo sito WordPress; font e icone sono inclusi, e Chrome parte con il suo traffico di fondo (aggiornamenti, sincronizzazione, telemetria) disattivato.
- La password resta nel tuo file. Gli script la leggono direttamente; non finisce mai in un file di configurazione o in un comando, e la skill dice a Claude di non leggerla.
- Il browser viene comandato attraverso un canale privato, non una porta di rete, e usa un profilo usa e getta che viene cancellato alla fine.

**Cosa succede sul sito**

- Nessun contenuto viene modificato o salvato. Le schermate "Aggiungi nuovo" non vengono mai aperte (WordPress crea una bozza appena si caricano), il salvataggio automatico viene disattivato su ogni schermata e a fine lavoro gli script escono dal sito.
- Quello che resta è legato all'account temporaneo: le sue preferenze dell'editor e un breve blocco "in modifica" sui contenuti aperti. Cancellato l'account, spariscono.
- La password viene inviata solo al modulo di accesso sull'indirizzo del tuo sito. Su un indirizzo `http://` non locale gli script si rifiutano di inviarla.

**Cosa devi fare tu**

- Quando puoi usa una copia di staging o locale e un account temporaneo con il ruolo del cliente. Alla fine cancella l'account e il file `.guide-password`.
- Guarda il PDF prima di inviarlo: gli screenshot mostrano quello che c'è nel pannello. Messaggi e dati dei clienti vengono sfocati o ritagliati, ma cosa è riservato lo sai tu.
- La cartella `inventory/` creata dalla skill può contenere nomi di persone e clienti. Non committarla.
- `shots.mjs` è codice: gira sul tuo computer e dentro il pannello già autenticato. Usa quelli che Claude scrive per il tuo sito, e leggi prima di eseguirli quelli ricevuti da altri.

Hai trovato un problema di sicurezza? Segnalalo in privato: vedi [SECURITY.md](SECURITY.md).

## Limiti

- Gli accessi con captcha, autenticazione a due fattori o indirizzo di login personalizzato non si possono automatizzare. Usa un account senza, oppure (su un sito locale con WP-CLI) un cookie di accesso: vedi `references/shots.md`.
- Elementor è supportato (le pagine costruite con Elementor vengono riconosciute, i widget elencati e l'editor si può fotografare), per ora provato su un solo sito reale. Gli altri page builder (Divi, WPBakery, Bricks…) vengono solo riconosciuti: lì gli screenshot richiedono più lavoro manuale.
- Testata su macOS. Gli script sono scritti per funzionare anche su Windows e Linux, ma lì non sono ancora stati provati.

Hai trovato un problema o un sito su cui fatica? [Apri una segnalazione](https://github.com/flbanca/wp-client-guide/issues).

## Licenza

[MIT](LICENSE) © Francesca Labanca. Font, icone e libreria colori inclusi mantengono le proprie licenze: vedi [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Progetto indipendente, non affiliato a Google, Automattic o alla WordPress Foundation.
