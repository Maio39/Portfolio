# Portfolio v3: "Un giorno in viaggio con Marco"

Data: 24 dicembre 2026 · Stato: **approvato da Marco il 24 dicembre 2026**, con la coerenza grafica come requisito (sezione 2.1)

Legenda: **[deciso]** scelto da Marco · **[proposta]** scelta mia, da confermare · **[serve]** manca un'informazione di Marco

## 1. Perché

Il sito attuale nasce da un tutorial e si vede: modelli 3D, recensioni e testi non sono di Marco. La v3 deve far capire in pochi minuti **chi è Marco** (viaggi, natura, sport, meditazione) e **cosa sa fare** (sviluppo full-stack), con una grafica che si ricorda.

**Per chi:** chi valuta Marco per un lavoro e ha un minuto, chi vuole affidargli un sito e chi è solo curioso.

**Riuscito se:**
- chi ha fretta trova esperienza, progetti e contatti con un clic, senza guardare le scene;
- chi scorre arriva in fondo senza scatti;
- ogni frase è vera e ogni link funziona.

**Fallito se:** lagga, sembra un modello comprato, nasconde le informazioni dietro gli effetti o contiene cose inventate.

**Fuori dalla prima versione:** blog, area riservata, audio, modulo di contatto, altre lingue oltre a italiano e inglese.

## 2. L'idea

Un'unica giornata, dall'alba alla notte. Un **filo rosso** e un **aereo di carta** accompagnano chi scorre da una tappa all'altra. **[deciso]**

Regole grafiche, uguali in ogni scena **[deciso]**:
- realismo da vita vera, nebbia e sole basso;
- filo e aereo dentro lo spazio della scena: passano dietro agli oggetti e **rimpiccioliscono con la distanza**;
- sfondo e primo piano nello stesso luogo e con la stessa luce, niente ritagli incollati;
- niente video 4K legato allo scroll, niente sfocature a tutto schermo.

### 2.1 Coerenza grafica **[deciso]**

Tutto il sito deve sembrare girato nello stesso giorno, dalla stessa macchina da presa.

| Elemento | Regola unica |
|---|---|
| Filo | Stesso rosso, stesso intreccio e stesso spessore in tutte le scene; cambia solo la luce che lo colpisce |
| Aereo | Stesso modello, stessa carta, stessa legge di rimpicciolimento con la distanza |
| Luce | Una sola giornata: il sole segue un percorso unico e i colori passano gradualmente da una tappa alla successiva |
| Aria | Nebbia o foschia in ogni scena: è lei a unire i luoghi e a coprire i passaggi |
| Pellicola | Stessi contrasto, grana e bordi leggermente scuri ovunque |
| Pietre e montagne | Stesso materiale in cresta, isole, meditazione e notte |
| Testi e comandi | Stesso carattere, stesse dimensioni, stessa posizione, stessi pulsanti |
| Movimento | Stessi tempi e stessa morbidezza per telecamera, testi e aereo |

Questi valori stanno in un solo punto del codice: nessuna scena può averne di propri. A ogni nuova scena Marco riceve un'immagine con **tutte le tappe affiancate**; se una stona, si corregge prima di andare avanti.

## 3. Le tappe

Otto tappe, ma solo **cinque luoghi** da costruire: due sono già in bozza. Cresta e lago ospitano più tappe, così il sito è più leggero e coerente. **[proposta]**

| # | Tappa | Ora | Luogo | Cosa racconta | Stato |
|---|---|---|---|---|---|
| 1 | Alba | alba | Pini nella nebbia | Chi sono | bozza approvata |
| 2 | Mondo | prima mattina | La Terra dall'alto | Viaggi | da fare |
| 3 | Bosco | mattina | Bosco nella nebbia dorata | Natura, come lavoro | **da rifare** |
| 4 | Sentiero | mezzogiorno | Cresta di montagna | Esperienza e formazione | da fare |
| 5 | Salita | pomeriggio | Stessa cresta, più in alto | Sport e tecnologie | da fare |
| 6 | Isole | luce dorata | Lago | Progetti | da fare |
| 7 | Meditazione | tramonto | Stesso lago | Una pausa | bozza approvata |
| 8 | Notte | notte | Stesso lago, con le stelle | Certificazioni e contatti | da fare |

### 1 · Alba: chi sono
- **Si vede:** la bozza attuale. L'aereo parte vicino a noi e si perde tra i pini.
- **Si fa:** il cursore sposta la vista e apre la nebbia.
- **IT:** "Marco Maier. Sviluppatore full-stack." / "Costruisco applicazioni web su misura, dal database all'interfaccia. Qui comincia un giorno in viaggio con me."
- **EN:** "Marco Maier. Full-stack developer." / "I build custom web applications, from the database to the interface. This is where a day on the road with me begins."
- **Pulsanti:** "Inizia il viaggio" · "Vai al sodo" (apre la versione breve, sezione 5).

### 2 · Mondo: viaggi
- **Si vede:** l'aereo sale oltre le nuvole e appare la Terra, realistica, con il confine tra notte e giorno. Il filo unisce i luoghi visitati.
- **Si fa:** si trascina la Terra; toccando un luogo si apre una cartolina con nome, anno e una frase.
- **Contenuto [serve]:** da 3 a 8 viaggi veri: luogo, anno, un ricordo in una riga; foto facoltativa.
- **Se mancano:** la tappa non viene pubblicata e dall'alba si scende subito nel bosco. Nessun viaggio inventato.

### 3 · Bosco: natura e modo di lavorare
- **La bozza attuale è bocciata [deciso]:** sembra forzata e scollegata da alba e meditazione. È un video piatto, dai colori freddi, si muove di lato e il filo gira attorno ai tronchi senza una meta.
- **Nuova direzione [proposta]:** si scende davvero dentro la nebbia dell'alba. Stessa luce dorata, che piano si schiarisce; la telecamera **avanza** lungo un sentiero, il filo lo segue e porta verso una radura luminosa. Profondità reale come nell'alba, **niente video**.
- Prima di costruirla, Marco approva una nuova bozza vista accanto ad alba e meditazione.
- **IT:** "Nel bosco rallento." / "La natura è il posto dove ritrovo il ritmo giusto." / "Lavoro allo stesso modo: prima capisco il terreno, poi scelgo la strada."
- **EN:** "In the woods I slow down." / "Nature is where I find the right pace." / "I work the same way: first I read the terrain, then I choose the path."

### 4 · Sentiero: esperienza e formazione
- **Si vede:** una cresta sopra la nebbia. Il filo passa da **tre pile di pietre**, una per tappa del percorso, realizzate come quelle della meditazione.
- **Si fa:** scorrendo ci si ferma a ogni pila; il testo si legge senza cliccare.

| Quando | IT | EN |
|---|---|---|
| 2023 - oggi | **Cloudhero, sviluppatore full-stack.** Sviluppo da zero progetti su misura per i clienti. Seguo l'avvio, analizzo i dati per scegliere la struttura giusta e lavoro con team diversi. C#, JavaScript, SQL, NoSQL, Docker, Kubernetes. | **Cloudhero, full-stack developer.** I build custom client projects from scratch. I help start them, analyse the data to choose the right structure and work with different teams. |
| 2022 - 2023 | **Microsoft Cloud Developer Academy (corso).** ASP.NET, C#, SQL Server, SQLite, Cosmos DB, Azure e pubblicazione di web app nel cloud. | **Microsoft Cloud Developer Academy (course).** ASP.NET, C#, databases, Azure and publishing web apps to the cloud. |
| 2021 - 2022 | **Talent Garden, Cybersecurity Bootcamp (corso).** Linux, analisi forense, attacco e difesa, ricerca delle vulnerabilità. | **Talent Garden, Cybersecurity Bootcamp (course).** Linux, digital forensics, attack and defence, vulnerability assessment. |

I due corsi sono indicati come **formazione**. Oggi compaiono sotto "Esperienza lavorativa", con titoli come "Analista di Cyber Security" che fanno pensare a un impiego.

### 5 · Salita: sport e tecnologie
- **Si vede:** la stessa cresta più in alto. Il filo diventa il **profilo di un'uscita**, con salite e discese.
- **Si fa:** lungo la salita si incontrano le tecnologie. Toccandone una si legge dove Marco l'ha usata. Nessuna percentuale o barra di livello: sarebbero numeri inventati.
- **Tecnologie:** C# e .NET, SQL, NoSQL, React, TypeScript, JavaScript, HTML e CSS, Azure, Docker, Kubernetes.
- **Contenuto [serve]:** quali sport pratica Marco e una frase per ciascuno.
- **Se mancano:** la tappa resta con le sole tecnologie, senza citare sport precisi.

### 6 · Isole: progetti
- **Si vede:** il lago nella luce dorata. Le schermate dei siti sono **stampe di carta appese al filo** sopra due isolotti e si riflettono nell'acqua.
- **Lollo Aperipizza (principale):** "Sito per un locale di Cerro Maggiore: aperipizza, cocktail e serate evento. Menu, posizione e contatti a portata di mano, pensato prima di tutto per il telefono." React, HTML, CSS, JavaScript. Pulsante "Visita il sito" verso https://lolloaperipizza.it **[deciso]**
- **Casa del Pane (secondario):** "Sito vetrina per il panificio di Michela e Antonella: pane artistico, pasticceria, caffetteria e catering." HTML, CSS, JavaScript. Etichetta "Attività chiusa", **nessun link**. **[deciso]**
- **MaiERP:** eliminato. **[deciso]**
- **EN:** "Website for a venue in Cerro Maggiore: aperipizza, cocktails and event nights. Menu, location and contacts close at hand, designed for phones first." / "Showcase website for Michela and Antonella's bakery." / "Business closed"
- **Immagini:** quella attuale di Lollo pesa 6,7 MB e mostra i volti dello staff: propongo una nuova schermata della pagina iniziale.

### 7 · Meditazione: una pausa
- **Si vede e si fa:** la bozza attuale: aereo che atterra sull'acqua, cerchi al tocco, respiro tenendo premuto. Il respiro è facoltativo e non blocca lo scroll.
- **IT:** "Qui mi fermo." / "Respira con me." · **EN:** "This is where I stop." / "Breathe with me."

### 8 · Notte: certificazioni e contatti
- **Si vede:** lo stesso lago sotto le stelle. Su una pietra, alla luce di una lanterna, un **passaporto** aperto con tre timbri.
- **Certificazioni**, con link alla verifica: CyberOps Associate (Cisco, Credly) · Deep Cybersecurity Bootcamp (Talent Garden) · CCNA: Introduction to Networks (Cisco, Credly). Via i testi pubblicitari dei corsi.
- **Contatti:** "Il viaggio continua. Scrivimi." / "The journey goes on. Write to me." Pulsanti email, LinkedIn e GitHub, più "Copia indirizzo".
- **Contenuto [serve]:** email da rendere pubblica e link LinkedIn. GitHub: https://github.com/Maio39, da confermare.
- L'aereo riparte e, cliccandolo, si torna all'alba.

## 4. Menu

- **Computer:** barra sottile sempre visibile in alto: nome (torna all'inizio) · Chi sono · Esperienza · Progetti · Contatti · IT/EN · "In breve".
- **A lato:** un filo verticale con un punto per tappa mostra dove siamo; ogni punto ha un nome e si può cliccare.
- **Telefono:** nome, IT/EN e pulsante "Menu" con le stesse voci a tutto schermo e pulsanti di almeno 44 px.
- Ogni voce porta direttamente alla tappa e ha un indirizzo proprio (per esempio `#progetti`), condivisibile. Il tasto Indietro funziona.
- **Lingua:** italiano se il browser è in italiano, altrimenti inglese; la scelta viene ricordata e cambiandola si resta nello stesso punto. Oggi il sito parte sempre in italiano.

## 5. Versione "In breve"

Una pagina di solo testo e immagini leggere, con gli stessi contenuti: chi sono, esperienza, tecnologie, progetti, certificazioni e contatti. **[proposta]**

Si apre dal menu e **parte da sola** se il dispositivo non regge il 3D o una scena non si carica. Usa gli stessi testi del viaggio, scritti una volta sola.

## 6. Telefono

- Stesse tappe e stessi testi, **inquadrature verticali apposta** (come nelle bozze): testo in alto, scena al centro, comandi in basso.
- File più leggeri: foto 2K, meno pietre e dettagli.
- Il dito sostituisce il cursore; lo scroll verticale non viene mai bloccato, nemmeno sulla Terra.
- La risoluzione si abbassa da sola se il telefono fatica.
- **Prova su un telefono vero** prima di pubblicare: finora è solo simulato.

## 7. Accessibilità

- Testi veri nella pagina, non disegnati nel 3D: leggibili da lettori di schermo e motori di ricerca.
- Tutto si usa da tastiera, con contrasto minimo 4,5:1 sui testi.
- Con "riduci movimento" attivo le scene sono ferme e cambiano senza voli.

## 8. Come si costruisce

**Strade considerate:**

| | Pro | Contro |
|---|---|---|
| **A. Un viaggio unico, scene caricate una alla volta (consigliata)** | Continuità, si riusano le bozze | Passaggi tra scene da curare |
| B. Una pagina separata per tappa | Più semplice | Si perde "un'unica giornata", attese tra le pagine |
| C. Sito classico con 3D solo all'inizio | Più leggero e veloce da fare | Non è lo stravolgimento richiesto |

**Con la A:**
- Si resta su Vite, React, Tailwind, three.js e i18next, già nel progetto. Le bozze sono prove: si riscrivono in pezzi ordinati, uno per scena.
- Una sola area 3D. In memoria restano al massimo la scena corrente e la prossima.
- I passaggi avvengono dentro nebbia o luce, che coprono il cambio.
- Contenuti e testi stanno in file separati dalle scene.
- Carattere delle bozze (Hanken Grotesk) incluso nel sito, senza servizi esterni.

**Limiti da rispettare:**

| | Computer | Telefono |
|---|---|---|
| Prima schermata, con l'apertura che prepara tutte le scene | massimo 12 MB | massimo 4 MB |
| Tutto il viaggio | massimo 30 MB | massimo 15 MB |
| Scroll | 60 fps sul Mac di Marco | almeno 50 fps |

Senza il video del bosco (24 MB) il viaggio diventa molto più leggero.

**Se qualcosa non si carica:** al posto della scena resta un'immagine ferma, con il testo sempre leggibile.

## 9. Cosa sparisce

Modelli e grafiche del tutorial, recensioni false, MaiERP, modulo di contatto rotto, "Termini" e "Privacy" senza pagina, icone social senza link, la scritta "Translated with DeepL.com" e i video pesanti delle certificazioni.

Frasi attuali che **non riporto senza conferma [serve]**: "specializzato in sistemi ERP" e "collaboro con clienti in tutto il mondo e in diversi fusi orari".

## 10. Ordine dei lavori

1. Ramo `v3.0` da `v1.3`. Il sito online non cambia.
2. Testi, menu e versione "In breve": da qui il sito è già completo e utilizzabile.
3. Alba e meditazione dalle bozze, nuovo bosco dopo l'ok sulla bozza, poi i passaggi.
4. Lago: isole e notte.
5. Cresta: sentiero e salita.
6. Mondo.
7. Prove su Chrome, Safari, Firefox e telefono vero.
8. Pubblicazione solo con l'ok di Marco. La `v1.3` resta disponibile per tornare indietro.

Marco vede e conferma ogni punto. Prima di ogni foto o texture da scaricare riceve l'elenco con fonte, licenza e peso. Il ramo remoto `v2.1_globe` si elimina solo dopo una conferma separata.

## 11. Cosa serve da Marco

| | Cosa | Se manca |
|---|---|---|
| 1 | Email pubblica e link LinkedIn | Contatti con il solo GitHub |
| 2 | Viaggi: luogo, anno, un ricordo | Tappa Mondo non pubblicata |
| 3 | Sport praticati | Salita con le sole tecnologie |
| 4 | ERP e clienti nel mondo: vero o no? | Frasi escluse |

Niente di questo blocca i primi tre punti dei lavori.
