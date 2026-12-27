# Portfolio v3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sostituire il portfolio attuale con "Un giorno in viaggio con Marco": otto tappe in un unico viaggio 3D coerente, più la versione "In breve".

**Architecture:** React disegna testi, menu e versione breve in una pagina normale. Dietro, un solo canvas three.js mostra una scena alla volta; un "regista" traduce lo scroll in scena e avanzamento. Colori, luce, filo, aereo e pellicola vivono in `src/look/` e tutte le scene li prendono da lì.

**Tech Stack:** Vite 6, React 18, Tailwind 4, three 0.173, i18next; test con Vitest e Chrome senza finestra.

**Spec:** `docs/superpowers/specs/2026-12-24-portfolio-v3-design.md`

## In parole semplici, per Marco

| Fase | Attività | Cosa vedi alla fine | Il tuo ok |
|---|---|---|---|
| A. Base | 1-4 | Sito già completo e leggibile, ancora senza 3D | sì |
| B. Linguaggio visivo | 5-6 | Filo, aereo, luce e pellicola unici | no |
| C. Prime tre scene | 7-10 | Alba e meditazione, nuovo bosco, passaggi | sì: prima la nuova bozza del bosco, poi la coerenza |
| D. Lago | 11-12 | Progetti e notte con i contatti | sì, con immagine di coerenza |
| E. Cresta | 13-14 | Esperienza, sport e tecnologie | sì, con immagine di coerenza |
| F. Mondo | 15 | Viaggi, se me li mandi | sì, con immagine di coerenza |
| G. Rifinitura | 16-17 | Prove su telefono vero e pubblicazione | sì, prima di pubblicare |

## Global Constraints

- Lavoro solo sul ramo locale `v3.0`, creato da `v1.3`. Commit locali a ogni attività; **nessun push e nessuna pubblicazione senza ok di Marco**.
- Il ramo remoto `v2.1_globe` non si tocca senza una conferma separata.
- Nessun contenuto inventato: viaggi, sport, email e LinkedIn arrivano da Marco. Non compaiono "specializzato in ERP" né "clienti in tutto il mondo" senza conferma.
- Ogni foto o texture da scaricare: prima elenco con fonte, licenza e peso, poi ok. Uniche aggiunte già previste: i pacchetti npm `vitest`, `jsdom`, `@testing-library/react` e `@fontsource-variable/hanken-grotesk`.
- `bozze-v3/` resta fuori da Git; i sorgenti delle bozze sono in `bozze-v3/sorgenti/`.
- Prima schermata: massimo 12 MB computer, 4 MB telefono (era 3 e 2: dal 27/12/2026 l'apertura scarica tutte le scene, così i passaggi non aspettano). Tutto il viaggio: 30 MB e 15 MB.
- Scroll: 60 fps sul Mac di Marco, almeno 50 fps su telefono.
- Niente `filter: blur()` a tutto schermo; niente video legati allo scroll.
- Contrasto dei testi almeno 4,5:1; pulsanti almeno 44 px; tutto usabile da tastiera; "riduci movimento" rispettato.
- Filo e aereo rimpiccioliscono sempre con la distanza e passano dietro agli oggetti.
- Colori, luce, grana, filo, aereo, pietre e tempi stanno **solo** in `src/look/`.
- Percorsi dei file pubblici sempre tramite `import.meta.env.BASE_URL` (il sito vive in `/Portfolio/`).

## Review Focus

1. Si apre un link come `#progetti` o si ricarica a metà: si arriva lì, con il testo subito leggibile (Attività 4 e 6).
2. Si salta dal menu a una scena non ancora caricata: mai schermo nero, prima testo e velo colorato (Attività 6).
3. Il 3D si blocca o un file non arriva a metà viaggio: resta un'immagine ferma con il testo (Attività 6).
4. Si ruota il telefono o cambia la barra del browser: si resta nella stessa tappa (Attività 6).
5. Si cambia lingua a metà: stessa tappa, nessun ricaricamento delle scene (Attività 4).

## Struttura dei file (in `portfolio/`)

| File | Responsabilità |
|---|---|
| `src/content/stages.js` | Elenco e ordine delle tappe, scena, lunghezza |
| `src/content/facts.js` | Lavori, progetti, certificazioni, tecnologie, viaggi, sport, contatti |
| `src/locales/{it,en}/translation.json` | Tutti i testi |
| `src/look/{day,film,flight,thread,plane,stone,ridges}.js` | Linguaggio visivo comune |
| `src/engine/{director,stage,quality}.js` | Scroll verso scena, canvas, qualità automatica |
| `src/scenes/{dawn,forest,lake,ridge,earth}.js` | I cinque luoghi |
| `src/ui/{App,Chapter,Nav,Rail,Brief,Breath,Postcard}.jsx` | Pagina, menu, versione breve, comandi |
| `src/ui/chapters/*.jsx` | Il contenuto di ogni tappa |
| `scripts/{shoot,look-sheet,budget}.mjs` | Prove nel browser, immagine di coerenza, peso |

---

## Fase A: base

### Task 1: Ramo, pulizia e strumenti di prova

**Files:** Modify `portfolio/package.json`, `portfolio/.gitignore`, `portfolio/index.html`; Delete i file del tutorial; Create `portfolio/vitest.config.js`, `portfolio/scripts/shoot.mjs`

**Interfaces:** Produces `npm test`; `shoot({url, width, height, dpr, reducedMotion, steps}) => Promise<Array>` con passi `scroll`, `wait`, `shot`, `eval`, `pointer`, ricavato da `bozze-v3/sorgenti/bosco/cdp.mjs`

- [x] **Step 1:** `git switch -c v3.0 v1.3`; aggiungere al primo commit `docs/superpowers/`. Non includere `.DS_Store`.
- [x] **Step 2:** Eliminare da `src/` tutti i componenti e le sezioni attuali e da `public/` modelli, texture, video e immagini. Tenere: `lolloaperipizzaProject.png`, `casadelpaneProject.png`, `CyberOpsAssoc.png`, `badgeCCNA.png`, `badgeTag.png`, `105197358.jpeg`. La `v1.3` conserva tutto il resto.
- [x] **Step 3:** Rimuovere da `package.json`: `@gsap/react`, `gsap`, `@react-three/fiber`, `@react-three/drei`, `@react-three/eslint-plugin`, `react-globe.gl`, `leva`, `maath`, `react-responsive`, `responsive`. Aggiungere i pacchetti dei Global Constraints e lo script `"test": "vitest run"`.
- [x] **Step 4:** Togliere `dist/` dal controllo di versione (`git rm -r --cached dist`, riga `dist` in `.gitignore`): `gh-pages` lo pubblica comunque.
- [x] **Step 5:** In `index.html`: titolo "Marco Maier, sviluppatore full-stack", descrizione, `lang="it"`, icona con percorso relativo alla base.
- [x] **Step 6:** `npm run build && npm test -- --passWithNoTests`. Atteso: entrambi senza errori con una `App` che mostra solo il nome.
- [x] **Step 7:** Commit `chore: start v3 from a clean base`.

### Task 2: Contenuti e lingue

**Files:** Create `src/content/stages.js`, `src/content/facts.js`; Modify `src/i18n.js`, `src/locales/*/translation.json`; Test `src/content/content.test.js`

**Interfaces:** Produces
- `STAGES: Array<{id, scene, length, span:[number,number], menu:string|null}>` (`length` in altezze di schermo, `span` è la parte della scena usata)
- `visibleStages(facts): STAGES` senza `mondo` se `facts.trips.length < 3`
- `facts = {jobs, courses, projects, certs, tech, trips, sports, links}`

| id | scene | length | span | menu |
|---|---|---|---|---|
| alba | dawn | 5 | 0-1 | chi-sono |
| mondo | earth | 4 | 0-1 | |
| bosco | forest | 6 | 0-1 | |
| sentiero | ridge | 5 | 0-.55 | esperienza |
| salita | ridge | 4 | .55-1 | |
| progetti | lake | 5 | 0-.4 | progetti |
| meditazione | lake | 5 | .4-.8 | |
| contatti | lake | 4 | .8-1 | contatti |

- [x] **Step 1: Test**

```js
test('it ed en hanno le stesse chiavi', () => expect(keys(it)).toEqual(keys(en)))
test('senza viaggi la tappa mondo sparisce', () =>
  expect(visibleStages({ ...facts, trips: [] }).map(s => s.id)).not.toContain('mondo'))
test('i corsi non sono lavori', () => expect(facts.jobs.map(j => j.id)).toEqual(['cloudhero']))
test('casa del pane non ha link', () => expect(facts.projects.find(p => p.id === 'casadelpane').url).toBeNull())
test('niente residui', () => expect(JSON.stringify([it, en, facts])).not.toMatch(/MaiERP|Adrian|DeepL|\bERP\b|marco@maier\.com/i))
test('i contatti mancanti non generano pulsanti', () => expect(activeLinks({ email: null, linkedin: null, github: 'x' })).toEqual([['github', 'x']]))
```

- [x] **Step 2:** `npm test` fallisce perché i moduli non esistono.
- [x] **Step 3:** Scrivere i due moduli, compresa `activeLinks(links): Array<[string,string]>`, e i testi copiati dalla sezione 3 della spec. Completare in inglese le parti che la spec abbrevia. Link delle certificazioni: i tre `href` di `src/constants/index.js` nella `v1.3`. `trips`, `sports`, `email`, `linkedin` partono vuoti.
- [x] **Step 4:** `i18n.js`: togliere `lng: 'it'`; `supportedLngs: ['it','en']`, `fallbackLng: 'en'`, `load: 'languageOnly'`, rilevamento `['localStorage','navigator']`; aggiornare `document.documentElement.lang` a ogni cambio.
- [x] **Step 5:** `npm test` passa. Commit `feat: add real content in two languages`.

### Task 3: Pagina leggibile e versione "In breve"

**Files:** Create `src/ui/{App,Chapter,Brief}.jsx`, `src/ui/chapters/*.jsx` (uno per tappa), `src/index.css`; Test `src/ui/App.test.jsx`

**Interfaces:** Consumes `visibleStages`, `facts`, `activeLinks`. Produces `mode: 'journey' | 'brief'` in `App`; `<Chapter stage>` = `<section id={stage.id}>` alta `length*100svh` in `journey`, naturale in `brief`; indirizzo `?breve` per la versione breve

- [x] **Step 1: Test**: in `brief` compaiono i tre titoli "Cloudhero", "Lollo Aperipizza", "CyberOps Associate"; un solo `h1`; Lollo ha un link a `https://lolloaperipizza.it`; "Attività chiusa" è presente senza link; nessun `canvas` in `brief`; meditazione esclusa da `brief`; nell'alba "Vai al sodo" apre `brief` e "Inizia il viaggio" scorre alla tappa seguente.
- [x] **Step 2:** Verificare che fallisca, poi scrivere i componenti. Le due modalità usano gli **stessi** componenti in `chapters/`.
- [x] **Step 3:** Stile dalle bozze (`bozze-v3/sorgenti/*/template.html`): Hanken Grotesk locale, testo `#fffdf3`, blocco in basso a sinistra su computer e in alto su telefono, passaggi con sola opacità e spostamento.
- [x] **Step 4:** `npm test` passa. `shoot` a 1440x810 e 390x844: nessuno scorrimento orizzontale. Commit `feat: add readable page and brief version`.

### Task 4: Menu, filo laterale, indirizzi e lingua

**Files:** Create `src/ui/{Nav,Rail}.jsx`, `src/engine/anchor.js`; Test `src/ui/Nav.test.jsx`

**Interfaces:** Produces `goTo(id, {smooth})`, `currentStage(): string`; evento `stagechange`

- [x] **Step 1: Test**: le voci sono Chi sono, Esperienza, Progetti, Contatti, IT/EN, In breve; un clic su Progetti porta l'indirizzo a `#progetti`; il tasto Indietro ripristina la tappa precedente; il cambio lingua a metà pagina mantiene `currentStage()`; il menu del telefono si chiude con Esc e restituisce il fuoco al pulsante; il filo laterale ha un pulsante con nome per ogni tappa visibile.
- [x] **Step 2:** Verificare che fallisca, poi implementare. Scorrendo si usa `replaceState`, dal menu `pushState`. Salti oltre due tappe: senza animazione, coperti dal velo.
- [x] **Step 3:** Prova nel browser: aprire direttamente `#progetti` mostra il titolo dei progetti entro 1 secondo, con italiano e inglese.
- [x] **Step 4:** Commit `feat: add navigation and deep links`. **Fermarsi: ok di Marco sulla fase A.**

## Fase B: linguaggio visivo

### Task 5: Luce, pellicola, filo e aereo unici

**Files:** Create `src/look/{day,film,flight,thread,plane}.js`; Test `src/look/look.test.js`

**Interfaces:** Produces
- `dayAt(stageId, local): {veil, haze, sun, shade: Color, sunElevation, exposure}` interpolato tra le tappe **visibili** vicine (il valore in tabella vale a `local = .5`; se `mondo` è nascosta, l'alba sfuma direttamente nel bosco)
- `FILM_GLSL`: `vec3 film(vec3 c, vec2 uv, float t)` con contrasto, bordi scuri e grana; `NOISE_GLSL`
- `createRoute(points)`: percorso unico, condiviso da filo e aereo
- `scaleAt(distance, near): number`, `minWidth(distance, fov, height): number`
- `createThread({route, segments, near, airGLSL, uniforms})` e `createPlane({route, near, airGLSL, uniforms})` => `{object, update({head, camera, time, dt, reduced}), dispose()}`; la testa del filo coincide con la coda dell'aereo

Valori iniziali, modificabili solo in questi file:

| | alba | mondo | bosco | sentiero | salita | progetti | meditazione | contatti |
|---|---|---|---|---|---|---|---|---|
| velo | `#EDB370` | `#BFD0DC` | `#E9CF9C` | `#DDE3E0` | `#EBD9B5` | `#EDB878` | `#D9905F` | `#1B2233` |

Filo `#B3120E`; carta `#F4EFE2`; bordi scuri da `.62` a `1`; grana `.015`; spessore minimo del filo `0.6 px`. Legge di distanza unica: `clamp((near/d)^0.85, 0.2, 1.2)` (quella approvata con l'alba), in aggiunta alla prospettiva reale.

- [x] **Step 1: Test**

```js
test('piu lontano, sempre piu piccolo', () => { for (let d = 2; d < 40; d++) expect(scaleAt(d + 1, 3) / (d + 1)).toBeLessThan(scaleAt(d, 3) / d) })
test('nessun salto di luce tra tappe vicine', () => pairs(ids).forEach(([a, b]) => expect(distance(dayAt(a, 1).veil, dayAt(b, 0).veil)).toBeLessThan(0.01)))
test('le scene non hanno colori o regole proprie', () => sceneSources().forEach(s =>
  expect(s).not.toMatch(/CatmullRomCurve3|Math\.pow\([\d.]+ \/ d|#[bB]3120[eE]|fract\(sin\(dot/)))
```

- [x] **Step 2:** Verificare che fallisca, poi estrarre il codice migliore dalle bozze: intreccio del filo dalla meditazione, inclinazione in curva dalla bozza del bosco, pieghe e carta dall'alba.
- [x] **Step 3:** `npm test` passa. Commit `feat: add shared visual language`.

### Task 6: Regista, canvas e qualità automatica

**Files:** Create `src/engine/{director,cast,stage,quality}.js`, `src/scenes.js`, `src/ui/{Backdrop.jsx,useKeepPlace.js,webgl.js}`, `lab/director.html`; Modify `src/ui/App.jsx`; Test `src/engine/engine.test.js`

**Interfaces:** Produces
- `locate(scrollY, layout): {stage, local, scene, sceneP, next, veil}`; `veil` sale a 1 al cambio di scena e resta 0 tra tappe della stessa scena
- Contratto di scena: `create(ctx): {load(), resize(w,h), update({p, dt, time, pointer, reduced, day}), render(renderer), dispose()}` con `ctx = {renderer, small, reduced, base}`
- `load()` si risolve solo quando la scena è pronta da disegnare: deve finire con `await renderer.compileAsync(scene, camera)`, altrimenti lo scroll scatta. Facoltativo: `maxDpr`
- Facoltativi: `warm(renderer)` prepara un oggetto per fotogramma prima che la scena compaia (true = finito); `tap(x, y)` riceve i tocchi fuori dai pulsanti; `maxDpr` limita la nitidezza. `still` può avere un'immagine per tappa
- Facoltativo: `sleep()` al posto di `dispose()` quando si esce dalla scena: libera solo il pesante, così al ritorno non si ricompila nulla
- Le scene si registrano in `src/scenes.js`: `{ nome: { still: { wide, tall }, open: () => import(...) } }`; `still` sta qui così è disponibile anche se il file della scena non arriva
- `nextDpr({fps, dpr, cap}): number`: scende sotto 57 fps, minimo 0.85, risale sopra 58.5
- `createStage(root, {scenes, stages, onFail})`

- [x] **Step 1: Test**: `locate` all'inizio, a metà e alla fine di ogni tappa; velo 0 tra `sentiero` e `salita`, 1 tra `bosco` e `sentiero`; stessa tappa e stesso `local` dopo un cambio di altezza della finestra; al massimo due scene vive dopo aver attraversato tutto il viaggio; `load()` che fallisce attiva `still` senza errori; `webglcontextlost` attiva `onFail`; `nextDpr` nei tre casi.
- [x] **Step 2:** Verificare che fallisca, poi implementare. La scena successiva si carica quando la corrente supera `local > .35`; finché non è pronta si vede il velo del colore di `dayAt`. Senza WebGL2 si passa a `brief`. A scheda nascosta il disegno si ferma.
- [x] **Step 3:** Prova nel browser con due scene di prova: salto da `#alba` a `#contatti`, nessun fotogramma nero (luminosità media sempre diversa da 0) e testo visibile entro 300 ms.
- [x] **Step 4:** Commit `feat: add scene director`.

## Fase C: prime tre scene

Regola per ogni scena: portare la bozza nel contratto della Task 6, togliendo colori, filo, aereo, grana e gestione dello scroll propri. Le immagini nuove si confrontano con quelle della bozza alle stesse posizioni. Ogni scena fornisce anche la propria immagine ferma (`still`, WebP sotto 250 KB, una orizzontale e una verticale), ricavata dalla scena stessa.

**Controllo di scena**, usato dalle attività 7-15: `shoot` a 1680x950 e 390x844, tre passate di scroll da 4 secondi. Atteso: almeno 58 fps, zero fotogrammi oltre 25 ms dopo la prima passata, nessun errore in console, `reducedMotion` con immagine ferma.

### Task 7: Alba

**Files:** Create `src/scenes/dawn.js`, `public/scenes/dawn/*` (foto 4K e 2K, profondità, maschera, nebbia, immagine ferma); Test `src/scenes/dawn.test.js`

**Interfaces:** Produces `create` secondo il contratto; il nome del file immagine cambia con `ctx.small`

- [x] **Step 1:** Test: con `small` si carica solo la versione 2K; peso totale computer sotto 2 MB, telefono sotto 0,9 MB.
- [x] **Step 2:** Portare `bozze-v3/sorgenti/alba/main.js`; mantenere l'ordine foto, filo, aereo, pini davanti.
- [x] **Step 3:** Controllo di scena. L'aereo finale è largo meno del 40% di quello iniziale.
- [x] **Step 4:** Commit `feat: add dawn scene`.

### Task 8: Bosco, da rifare

La bozza `bosco-raggi` è bocciata da Marco (forzata, scollegata). Non si porta la ripresa video. Si esegue **dopo la Task 9**, così la nuova bozza si giudica tra alba e meditazione già definitive.

**Files:** Create `bozze-v3/bosco-nuovo.html` (prova), poi `src/scenes/forest.js`, `public/scenes/forest/*`; Test `src/scenes/forest.test.js`

- [x] **Step 1: Due inquadrature ferme**, con luce, filo e aereo di `src/look/`: (a) un fotogramma della ripresa del bosco reso in profondità con il metodo dell'alba e riportato alla luce dorata; (b) bosco 3D dal vivo, con tronchi e nebbia veri nello spazio. Se serve una foto nuova: elenco con fonte, licenza e peso, poi ok.
- [x] **Step 2:** Mostrarle a Marco affiancate ad alba e meditazione. **Scelta di Marco: A, bosco vero in profondità.**
- [x] **Step 3:** Bozza in movimento. La foto in profondità è stata poi bocciata (sfocata, piatta): **Marco vuole un sentiero 3D vero.** Rifatto con materiali scansionati, camminata, vento e animali; approvato il 26/12.
- [x] **Step 4:** Test: nessun file video in `public/scenes/forest/`; peso sotto 9,5 MB computer e 2,6 MB telefono (il tetto iniziale, 3 e 1,2 MB, era per una foto). Si scarica in sottofondo durante l'alba.
- [x] **Step 5:** Portarla nel contratto di scena, controllo di scena, commit `feat: add forest scene`.

### Task 9: Lago e meditazione

**Files:** Create `src/scenes/lake.js`, `src/look/{sky,stone,ridges}.js`, `src/engine/breath.js`, `src/ui/Breath.jsx`; Test `src/ui/Breath.test.jsx`

**Interfaces:** Produces
- `createStones({defs, uniforms})`, `STONE_GLSL`; `RIDGES_GLSL`: `vec4 ridges(vec3 world, vec3 eye)`
- `lake.update` riceve `breath` (0..1) da `src/engine/breath.js`; `<Breath onChange>` visibile solo nella tappa `meditazione`

- [x] **Step 1: Test**: tenendo premuto per 4 s arriva a 1, rilasciando per 5 s torna a 0; funziona con Spazio e Invio; perdere il fuoco rilascia; un trascinamento verticale di oltre 12 px annulla il respiro e lascia scorrere la pagina.
- [x] **Step 2:** Verificare che fallisca, poi portare `bozze-v3/sorgenti/meditazione/main.js` sull'intervallo `.4-.8`, spostando pietre e montagne in `src/look/`.
- [x] **Step 3:** Controllo di scena, anche durante il respiro. Commit `feat: add lake and breathing`.

### Task 10: Passaggi e immagine di coerenza

**Files:** Create `scripts/look-sheet.mjs`; Modify `src/engine/stage.js`

**Interfaces:** Produces `npm run look` => `bozze-v3/coerenza.jpg`: ogni tappa a inizio, metà e fine, computer e telefono, più i misuratori

- [x] **Step 1:** I misuratori (`scripts/look-measure.mjs`, `npm run look`) falliscono se: la tinta media del filo esce da 350°-12° in una tappa; ai due lati di un cambio scena con velo 1 il colore medio differisce di oltre 3/255; il testo ha contrasto sotto 4,5:1.
- [x] **Step 2:** (La cresta, quando si costruisce, deve far entrare e uscire l'aereo a sinistra.) Rendere leggibile il menu su computer sopra i cieli chiari (alba, progetti e tappe ancora senza scena: oggi 2,7-3,5:1). Rifinire i passaggi alba, bosco e lago: l'aereo entra nella foschia ed esce nella scena successiva dallo stesso lato dello schermo.
- [x] **Step 3:** `npm run look` senza errori; guardare l'immagine e correggere in `src/look/` ciò che stona.
- [x] **Step 4:** Commit `feat: connect scenes with matching light`. **Fermarsi: ok di Marco sulla coerenza.**

## Fase D: lago

### Task 11: Isole, i progetti

**Files:** Modify `src/scenes/lake.js`, `src/ui/chapters/Projects.jsx`; Create `public/scenes/lake/{lollo,casadelpane}.webp`; Test `src/ui/Projects.test.jsx`

- [x] **Step 1:** Nuova schermata della pagina iniziale di `lolloaperipizza.it`, senza volti; entrambe in WebP larghe 1600 px, sotto 200 KB.
- [x] **Step 2:** Test: "Visita il sito" si apre in una nuova scheda con `rel="noopener"`; Casa del Pane senza link; i pulsanti sono HTML, raggiungibili da tastiera.
- [x] **Step 3:** Intervallo `0-.4`, luce dorata: due isolotti con le pietre comuni, stampe con la stessa carta dell'aereo appese al filo, che oscillano piano e si riflettono. Lollo in primo piano, Casa del Pane più lontano e più piccolo. Toccando una stampa la telecamera si avvicina.
- [x] **Step 4:** Controllo di scena e `npm run look`. Commit `feat: add projects on the lake`.

### Task 12: Notte, certificazioni e contatti

**Files:** Modify `src/scenes/lake.js`, `src/ui/chapters/Contacts.jsx`; Test `src/ui/Contacts.test.jsx`

- [x] **Step 1: Test**: tre certificazioni con i link giusti; compaiono solo i contatti presenti; "Copia indirizzo" conferma a voce e a schermo, e se la copia è negata seleziona il testo; "Torna all'alba" riporta all'inizio.
- [x] **Step 2:** Intervallo `.8-1`: stelle, lanterna su una pietra, passaporto con tre timbri. La lanterna illumina davvero pietre, acqua e filo. L'aereo riparte dall'acqua.
- [x] **Step 3:** Controllo di scena e `npm run look`. Commit `feat: add night and contacts`. **Fermarsi: ok di Marco.**

## Fase E: cresta

### Task 13: Sentiero, esperienza e formazione

**Files:** Create `src/scenes/ridge.js`; Modify `src/ui/chapters/Path.jsx`; Test `src/scenes/ridge.test.js`

**Interfaces:** Consumes `createStones`, `RIDGES_GLSL`. Produces `cairnProgress(i): number`, il punto di scroll in cui la pila `i` è a fuoco

- [x] **Step 1: Test**: tre pile in ordine 2023, 2022, 2021; il testo `i` è visibile quando la sua pila è a fuoco; "Formazione" compare sui due corsi.
- [x] **Step 2:** Cresta 3D con lo stesso materiale delle pietre, mare di nebbia sotto e le montagne del lago all'orizzonte. Il filo gira attorno alle pile e sparisce dietro. Prima un'inquadratura ferma, che deve reggere accanto alla meditazione in `npm run look`; poi il movimento.
- [x] **Step 3:** Controllo di scena. Commit `feat: add ridge with experience`.

### Task 14: Salita, sport e tecnologie

**Files:** Modify `src/scenes/ridge.js`, `src/ui/chapters/Climb.jsx`; Test `src/ui/Climb.test.jsx`

- [x] **Step 1: Test**: dieci tecnologie, ognuna un pulsante con testo che dice dove è stata usata secondo `facts`; nessuna percentuale; con `sports: []` nessun cenno a sport precisi.
- [x] **Step 2:** Il filo segue il crinale e disegna il profilo della salita; le tecnologie sono sassolini accanto al filo, con etichette HTML.
- [x] **Step 3:** Controllo di scena e `npm run look`. Commit `feat: add climb with technologies`. **Fermarsi: ok di Marco.**

## Fase F: mondo

### Task 15: Mondo, i viaggi

Si esegue solo con almeno tre viaggi in `facts.trips`; altrimenti si salta e la tappa resta nascosta.

**Stato al 26 dicembre 2026:** saltato, `facts.trips` è vuoto. Si riprende dallo Step 1 quando Marco manda almeno tre viaggi.

**Files:** Create `src/scenes/earth.js`, `src/ui/Postcard.jsx`, `public/scenes/earth/*`; Test `src/scenes/earth.test.js`

**Interfaces:** `trips: Array<{id, lat, lon, year, place:{it,en}, note:{it,en}, photo?}>`; Produces `toSphere(lat, lon, r): Vector3`

- [ ] **Step 1:** Proporre a Marco le mappe della Terra (giorno, notte, nuvole; partire dalle immagini pubbliche NASA) con fonte, licenza e peso. Aspettare l'ok.
- [ ] **Step 2: Test**: `toSphere(0, 0, 1)` e `toSphere(90, 0, 1)` corretti; un luogo dietro al globo non è cliccabile; ogni luogo è raggiungibile da un elenco HTML; il trascinamento orizzontale gira la Terra, quello verticale scorre la pagina.
- [ ] **Step 3:** Terra con confine giorno/notte, nuvole e atmosfera; filo tra i luoghi in ordine di anno, nascosto dietro al globo. Mappe sotto 3 MB computer e 1,2 MB telefono.
- [ ] **Step 4:** Controllo di scena e `npm run look`. Commit `feat: add earth with trips`. **Fermarsi: ok di Marco.**

## Fase G: rifinitura

### Task 16: Peso, accessibilità e browser

**Files:** Create `scripts/budget.mjs`; Modify ciò che le prove segnalano

- [x] **Step 1:** `npm run budget` misura i file scaricati davvero con `shoot`, per prima schermata e viaggio intero, e fallisce oltre i limiti dei Global Constraints.
- [ ] **Step 2:** Giro completo da sola tastiera e con VoiceOver; "riduci movimento"; zoom testo 200%; schermo 320 px.
- [x] **Step 3:** Safari e Firefox: ogni tappa, compresi bosco e respiro. Anteprima dell'immagine di condivisione e della descrizione nelle due lingue.
- [ ] **Step 4:** Prova sul telefono di Marco in rete locale (`npm run dev -- --host`): fluidità, calore, tocco, rotazione.
- [x] **Step 5:** Commit `fix: polish performance and accessibility`.

> Fatto il 26/12/2026: peso, tastiera, albero dei nomi per i lettori di schermo, testo al 200%, 320 px, Safari 27, Firefox 150, WebKit precedente, anteprima di condivisione. Restano a Marco: ascolto con VoiceOver (Step 2) e prova sul telefono (Step 4).

### Task 17: Pubblicazione

- [x] **Step 1:** `npm test && npm run budget && npm run look && npm run build` senza errori; `git grep -nEi "maierp|adrian|deepl|k9000" -- portfolio/src portfolio/public portfolio/index.html` non trova nulla, tranne il test dei residui.
- [ ] **Step 2:** Mostrare a Marco la versione finale e chiedere **due conferme distinte**: inviare `v3.0` a GitHub; pubblicare con `npm run deploy`.
- [ ] **Step 3:** Dopo la pubblicazione provare il sito online su computer e telefono: tutte le tappe, i link diretti e i contatti. Per tornare indietro: `npm run deploy` dalla `v1.3`.
- [ ] **Step 4:** Chiedere conferma, a parte, per eliminare `v2.1_globe` da GitHub (contiene un commit unico, `9bc3787`; non si recupera facilmente).
