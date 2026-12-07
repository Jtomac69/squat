# Squat coach – web app per iPhone (Safari)

Port in JavaScript di `pose-webcam/squat_coach.py`: stesse soglie e stessa macchina a stati,
ma con **MediaPipe Pose Landmarker** (`@mediapipe/tasks-vision` 1.2.3, delegate GPU via WebGL,
fallback CPU) al posto di YOLO11-pose. Tutto gira **sul telefono**: nessun video esce dall'iPhone.

**PWA offline**: libreria, wasm e modelli sono nella cartella (nessun CDN). Dopo il primo avvio
dall'icona in Home funziona anche in modalità aereo.

## Cosa fa
- Ripetizioni (ALTO → DISCESA → SALITA), profondità normalizzata sulla coscia (auto-calibrata: 2 s in piedi fermo)
- FPPA per ginocchio (valgismo > 10°, Munro et al. 2012), rapporto ginocchia/caviglie, inclinazione bacino,
  spostamento laterale del carico, larghezza piedi, tempi discesa/salita, punteggio per ripetizione
- All'avvio: numero di ripetizioni della serie e ritmo (discesa / fermo in basso / salita / pausa in piedi, secondi; ricordati sul telefono)
- **Metronomo visivo** in alto, leggibile a 3 m: fase grande (GIÙ / FERMO / SU / PAUSA) col suo colore, conto alla rovescia in secondi,
  barra che si riempie con una tacca per secondo, mini-barra dell'intero ciclo e **bordo dello schermo** del colore della fase.
  Bip a ogni cambio di fase e tic a ogni secondo: **spenti di default**, si attivano col tasto "Bip". Parte dopo la calibrazione (3 s "PRONTI"), si ferma a serie completata
- Sotto il numero grande: tempi reali della rep (↓ discesa, ▪ basso, ↑ salita), verdi se entro ±35% (min 0,6 s) dal ritmo impostato, gialli se fuori.
  La voce corregge il ritmo solo se è fuori per 2 rep di fila nello stesso verso, al massimo una volta ogni 3 rep.
- Misura dei tempi: attraversamenti al 10% e 90% dell'escursione della profondità, durata stimata come (t90−t10)/0,62
  (i movimenti fluidi partono e arrivano lenti; profilo minimum-jerk → −15%, velocità costante con rampe → +5/+15%)
- Numero della ripetizione **grande al centro** a ogni squat completato (es. 7/10; verde ≥ 80 punti, rosso sotto), poi resta tenue
- Voce in italiano (numero della rep + 1-2 correzioni), schermo sempre acceso (Wake Lock)
- **Motivazione vocale** (tasto "Motiva", offline): frasi varie sulle rep buone (non a ogni rep, mai la stessa due volte di fila),
  serie di rep perfette (3, 5, 10…), metà serie, "ultime tre / ancora due / dai, ancora una", riepilogo finale
  (rep, rep pulite, punteggio medio). Priorità: numero > correzioni > motivazione, in un'unica frase (niente sovrapposizioni)
- Camera frontale (specchiata) o posteriore; in alternativa analisi di un video della Galleria
- Durante la serie niente testo di dettaglio a schermo: solo scheletro, metronomo, numero grande con i tempi e gli avvisi di inquadratura
- **Riepilogo serie** (si apre da solo a fine serie, o col tasto "Riepilogo"): riquadri con rep, punteggio medio, rep pulite,
  angolo coscia medio e tempo medio; grafici SVG offline (punteggio, profondità come angolo coscia, FPPA sx/dx con soglia 10°,
  tempi discesa/fermo/salita con obiettivo e fascia di tolleranza, carico laterale, inclinazione bacino); tocca un grafico per il valore
  della singola rep; tabella con tutte le rep, note sugli errori e riga delle medie. Da qui: CSV e "Nuova serie"
- Export CSV (foglio di condivisione iOS), con tempi discesa/basso/salita/pausa e note
- **Nessun video viene registrato o salvato**: i fotogrammi sono analizzati al volo in memoria e scartati; restano solo i numeri (CSV su richiesta) e le impostazioni (localStorage)
- Scheletro: testa = cerchio sul naso, collo naso → centro spalle, niente occhi/orecchie,
  lato sinistro arancio, destro blu; ginocchio verde/rosso secondo il FPPA, linea tratteggiata anca-caviglia

Destra/sinistra sono sempre **della persona** (MediaPipe le distingue), quindi i messaggi sono
corretti anche con l'immagine specchiata.

## Contenuto della cartella
```
index.html               app (unico file di codice)
sw.js                    service worker: precache di tutto (cambia VERSION dopo ogni modifica)
manifest.webmanifest     nome, icone, display standalone
icons/                   apple-touch-icon 180, 192, 512, maskable 512
lib/vision_bundle.mjs    @mediapipe/tasks-vision 1.2.3 (ESM)
lib/wasm/                vision_wasm_internal.js + .wasm (~15 MB)
models/                  pose_landmarker lite (5.8 MB), full (9.4 MB), heavy (30.7 MB), float16
avvia.bat                test locale con tunnel Cloudflare
.nojekyll                GitHub Pages serve i file così come sono
```
Precache al primo avvio: app + wasm + Lite + Full (~30 MB). **Heavy** si salva in cache la prima volta
che lo avvii online; nella schermata iniziale ogni modello non ancora in cache è segnato.

## Pubblicare su GitHub Pages (da Windows)
Serve un URL HTTPS **fisso**: la cache offline è legata all'indirizzo, e quello di trycloudflare cambia
a ogni avvio. Il caricamento dal browser di GitHub è limitato a 25 MB per file (heavy è 30 MB), quindi usa git:

1. Su github.com crea un repository **pubblico** vuoto, es. `squat` (Pages su repo privati è a pagamento).
2. PowerShell:
   ```powershell
   winget install --id Git.Git -e        # solo la prima volta, poi riapri PowerShell
   cd D:\squat
   git init -b main
   git add .
   git commit -m "Squat coach PWA"
   git remote add origin https://github.com/<utente>/squat.git
   git push -u origin main               # login nel browser la prima volta
   ```
3. Repository → Settings → Pages → Source *Deploy from a branch* → `main` / `/ (root)` → Save.
4. Dopo 1-2 minuti: `https://<utente>.github.io/squat/`.

Aggiornamenti: modifica i file, **incrementa `VERSION` in `sw.js`** (es. `squat-v2`), poi
`git add . && git commit -m "..." && git push`. Il telefono prende la nuova versione alla prima apertura online
(a volte serve chiudere e riaprire l'app).

## Installare su iPhone (Aggiungi a Home)
1. Safari → apri `https://<utente>.github.io/squat/` → Condividi → **Aggiungi alla schermata Home** (lascia attivo "Apri come app web").
2. **Apri l'app dall'icona, con rete attiva**, e aspetta in basso "Offline pronto ✓ (lite, full)".
   L'app in Home ha uno spazio di archiviazione separato da Safari: la cache fatta in Safari non vale.
3. Se vuoi Heavy offline: selezionalo e premi "Avvia camera" una volta online.
4. Prova: modalità aereo → apri l'icona → Avvia camera.

Note iOS: il permesso camera può essere richiesto a ogni apertura (comportamento delle web app in Home).
La cache si perde se elimini l'icona o cancelli i dati del sito (Impostazioni → App → Safari → Avanzate → Dati siti web).

## Test sul PC (tunnel)
`avvia.bat` serve la cartella con `python` (MIME corretti per `.mjs`/`.wasm`) e la espone con
`cloudflared tunnel` su un URL `https://<nome-casuale>.trycloudflare.com`. Va bene per provare, non per l'offline.

## Audio su iPhone
- Tasto **🔊 Prova audio** (schermata iniziale e barra in basso): bip + "Audio attivo, uno, due, tre" e una riga di diagnosi
  (stato audio, sessione, numero di voci italiane).
- L'app imposta la sessione audio su *playback* (`navigator.audioSession`), quindi suona anche con l'interruttore silenzioso attivo.
- Se non senti niente: alza il volume **mentre l'app suona** (volume contenuti, non suoneria), disattiva Full Immersion/modalità silenziosa,
  controlla Impostazioni → Accessibilità → Contenuto letto ad alta voce → Voci → Italiano (scarica una voce se manca), poi chiudi e riapri l'app.

## Video bloccato
Su iOS l'avvio dell'audio (bip del metronomo, voce) può mettere in pausa il video della camera: l'immagine si ferma mentre la barra
continua. Un watchdog riprende il video entro ~1 s e, se la traccia della camera si è fermata, la riapre (in alto a destra compare
"riavvii N"). Se succede spesso: tasto Voce spento come prova, e segnala il numero di riavvii.

## Uso
- "Avvia camera" → consenti la camera, oppure "analizza un video" dalla Galleria.
- Telefono a ~1 m da terra, dritto (anche in orizzontale), tu intero a 2,5–3,5 m.
- Se va lento: modello "Lite". In alto a destra fps e delegate (GPU/CPU).

## Limiti (come la versione Python)
Vista frontale: non vede busto in avanti, ginocchia oltre le punte, talloni, butt wink.
Il FPPA 2D nasce per lo single-leg squat (~60° di flessione): vicino al parallelo la coscia
è di scorcio e l'angolo si gonfia, quindi conta di più l'andamento tra ripetizioni del valore assoluto.
