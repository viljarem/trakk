# Tråkk

Treningsapp for sykkelrulle, tredemølle og styrketrening som kjører rett i nettleseren (Chrome eller Edge på Mac/PC, eller Chrome på et Android-nettbrett). Styrke virker også på mobil, iPhone inkludert.

- Styrer smartrulle via Bluetooth FTMS: ERG (fast watt) og stigning. Laget for Elite Suito-T, men skal virke med andre ruller som støtter FTMS
- Pulsbelte og wattmåler via standard Bluetooth. Sensorer som faller ut, kobles til igjen av seg selv
- Zwift Click (v1 og v2): + / − justerer watt (fri sykling) eller intensitet (økt)
- Planlagte økter fra intervals.icu hentes av seg selv (i dag og sju dager fram), eller import av .zwo-filer
- Ruter tegnet i kart, med motstand etter terreng og virtuelle gir (Click eller Di2)
- Tymewear VitalPro: VE og pustefrekvens live, med Tyme-soner og tid i sone
- Forside med tre valg: sykkel, løp og styrke, med neste planlagte økt for hver
- Styrke og kjerne: logg settene mens økta går, med pausetid, tidtaker for planke og lignende, hva du løftet sist og forslag til neste vekt
- Statistikk per øvelse, og import av tidligere styrkeøkter fra tekst
- Løpemodus for mølle uten Bluetooth: Stryd gir fart, kadens og watt (ellers stiller du farten selv), med tempo, km-tider, løpeøkter fra intervals.icu og tale ved intervallbytte
- Øktvisning: alt du trenger underveis på én skjerm, også på nettbrett, stående eller liggende. Nedtelling for steget, drag igjen, neste steg og tekst fra økta, avvik fra målet i ringen og graf med egne felt for effekt, puls og pust
- Økta lagres underveis og kan hentes fram igjen etter krasj eller omlasting
- Historikk over alle økter, med oppsummering per drag
- Ferdige økter lastes automatisk opp til intervals.icu som FIT-fil (med pustedata og runder). Feiler det, prøver Tråkk igjen senere, og filen kan lastes ned

## Bruk

Åpne siden i Chrome eller Edge. Safari og Firefox støtter ikke Web Bluetooth. Styrkemodusen trenger ikke Bluetooth og virker i alle nettlesere.
Velg sykkel, løp eller styrke på forsiden. «‹ Tråkk» øverst tar deg tilbake dit, når ingen økt pågår.
Legg inn FTP og intervals.icu API-nøkkel under Innstillinger. Nøkkelen lagres bare lokalt i nettleseren.

Tastatur: ↑/↓ juster, shift for større steg, mellomrom start/pause, V øktvisning av/på.

## Sensorer

Trykk på en sensor øverst, og velg den i listen nettleseren viser. Nettleseren husker ikke valget, så sensorene velges på nytt når siden er lastet på nytt.

- **Grønn prikk:** tilkoblet. Trykk på sensoren for å se navn og batteri, eller for å koble den fra.
- **Oransje prikk:** Tråkk kobler til, eller har mistet kontakten. Tråkk prøver igjen til sensoren er tilbake, også når den har vært borte lenge. Så lenge viser flisen «–», og økta lagres uten tall fra den sensoren.
- **Grå prikk:** ikke valgt. Får Tråkk ikke kontakt med en sensor du velger, står det hva du kan prøve.
- Faller wattmåleren ut, brukes watt fra rulla, og omvendt. Faller Stryd ut, fortsetter løpeøkta med farten du hadde.
- Bare én app om gangen kan styre rulla. Nekter den Tråkk å styre, vises watt og kadens likevel, og Tråkk tar over når den andre appen har sluppet den.
- I pause og når økta er over, går rulla ned til høyst halvparten av FTP. Når du fortsetter, får den målet tilbake.
- Skjermen holdes våken mens økta går, og et kvarter inn i en pause.
- Click v1 er én knapp. Click v2 er to løse knapper: koble til den høyre, der + øker og B senker. Den venstre er låst av Zwift, og slutter å sende etter rundt et minutt hvis den ikke har vært koblet til Zwift-appen det siste døgnet.
- Click og Di2 legger seg til å sove når de ikke brukes. Trykk én gang for å vekke dem, så er de tilbake etter et øyeblikk.
- På Android glemmer Chrome en sensor som har vært borte i noen minutter. Trykk på den og søk på nytt.

Virker en sensor ikke som den skal, trykk «Kopier logg» nederst under Innstillinger rett etterpå. Loggen viser hva sensorene svarte. Den blir på enheten til du limer den inn et sted, og inneholder ikke API-nøkkelen.

## Planlagte økter

Planlegg øktene på intervals.icu. Når API-nøkkelen er lagt inn, henter Tråkk øktene fra i dag og sju dager fram av seg selv: når appen åpnes, og når du kommer tilbake til den etter mer enn en halvtime. Forsiden viser neste økt for hver sport. «Hent fra intervals.icu» under Økter henter på nytt med en gang.

- Tråkk husker planen på enheten, så den finnes også uten nett.
- En planlagt økt du har gjort i Tråkk, merkes «gjort» og kobles til planen når den lastes opp.
- Sykkel- og løpeøkter må ha steg fra økteditoren på intervals.icu. Styrkeøkter leses fra beskrivelsen, med én øvelse per linje.

## Øktvisning

Når du trykker Start, går Tråkk over i øktvisning: tallene, grafen og knappene får plass på én skjerm, og menyer og lister skjules. Knappen nederst til høyre (eller V) slår den av og på, og knappen øverst til høyre gir fullskjerm. Visningen lukkes av seg selv når økta er lagret.

- Stegpanelet viser tida som er igjen av steget og hva steget er, som «Terskel 2 av 5» eller «Pause · 3 drag igjen». En strek per drag viser hvor mange som er gjort, og draget du er i, fylles etter hvert. Nederst står neste steg med varighet og mål. De siste fem sekundene blir panelet oransje.
- Tråkk leser opp neste steg ti sekunder før det starter og piper de tre siste sekundene. Hopper du over et steg med «Neste», leses det nye steget opp.
- Tekst fra økta: beskrivelsen står over grafen (trykk på den for å lese alt), og tekst på steget står i stegpanelet og leses opp. Fra intervals.icu er det beskrivelsen og teksten på stegene, og fra .zwo-filer beskrivelsen og tekstmeldingene.
- Ringen viser hvor langt du er kommet i draget (eller kilometeren, eller ruta). Tallet skifter farge når du ligger under eller over målet, og linjen under sier hvor mye.
- Flisene viser snitt og maks underveis.
- Grafen har planen som flater og det du faktisk gjør som linje. Puls og pust har egne felt under, med hver sin skala. Hold pekeren over grafen for å lese av verdiene på et tidspunkt.
- Nettbrett har egne oppsett for stående og liggende skjerm. Liggende, der Chrome tar mye av høyden, blir topplinja og knappene mindre så grafen får plass. Fullskjerm, eller Tråkk lagt til på startskjermen, gir mest plass.

## Løping på mølle

Velg «Løp» øverst. Koble til Stryd, pulsbelte og eventuelt pustesensoren.
Legg inn terskeltempo, terskelwatt og terskelpuls under Innstillinger, eller hent dem fra intervals.icu.
Uten Stryd bruker Tråkk farten du stiller inn med + / −. I en økt med tempomål viser Tråkk hvilken fart du skal stille mølla på, både for steget du er i og for det neste.
Et Android-nettbrett i Chrome ved mølla fungerer fint, stående eller liggende.
Økta lastes opp som løping fra Tråkk, så ikke lagre den samme økta på klokka også.

## Styrke og kjerne

Velg «Styrke» øverst. Start fra en mal, fra en styrkeøkt du har planlagt på intervals.icu, eller med en tom økt der du velger øvelsene underveis.

- Hver øvelse viser hva du gjorde sist, og et forslag til i dag. Klarte du alle arbeidssettene sist, går vekta opp ett steg (2,5 kg, kan endres under Innstillinger). Uten vekt foreslås én rep mer, og i tidsøvelser fem sekunder mer. Er det over åtte uker siden sist, foreslås det samme som sist.
- Kryss av settet når det er gjort. Pausen starter av seg selv, og når den er over, piper Tråkk og sier hva som er neste. Planke og andre tidsøvelser har egen tidtaker med fem sekunders nedtelling.
- Statistikk viser beste resultat for hver øvelse: anslått 1RM for øvelser med vekt, flest reps med kroppsvekt, og lengste tid. Trykk på en øvelse for å se utviklingen over tid og alle gangene. Under en økt kommer du dit ved å trykke på navnet til øvelsen.
- I «Pull-ups med avlastning» skriver du hvor mange kilo apparatet hjelper med. Det vises som −20 kg, teller ikke som volum, og mindre avlastning enn før er rekord.
- Mangler en øvelse, lager du den selv. Maler lages og endres under Økter, og en ferdig økt kan lagres som mal.
- I en økt planlagt på intervals.icu legges øvelsene inn av seg selv når de står på hver sin linje, som «Knebøy 3x5 @ 70 kg» eller «Planke 3x45s».
- Økta lagres underveis og hentes fram igjen hvis siden lukkes.
- Når du avslutter, kan du gi økta en RPE fra 1 til 10. Økta lastes opp til intervals.icu som styrketrening: settene ligger i FIT-fila, og en oppsummering står i beskrivelsen.
- Volumet (vekt × reps) regnes som på intervals.icu: et sett per side telles én gang.

Pulsbelte kan kobles til i Chrome på Mac, PC eller Android, og da kommer pulsen med i økta.

### Importere tidligere økter

Velg «Importer økter» under Historikk, og lim inn teksten eller velg en tekstfil. Tråkk viser hva den har forstått, og hvilke linjer som ikke er med, før noe lagres. Teksten tolkes på enheten og sendes ingen steder.

```
Mal: Styrke A
Knebøy: 3 × 5, pause 120 s
Planke: 2 × 0:45

3.2.2025 Styrke A
Knebøy: oppv. 40 kg × 8; 60 kg × 5, 5, 4
Pull-ups: +5 kg × 6, 5
Pull-ups med avlastning: −20 kg × 8
Sideplanke: 45 s, 40 s per side
Tåhev: 80 kg × 15 (i smithmaskin)
```

- En økt starter med dato og navn, og har én linje per øvelse. Repsene i hvert sett skilles med komma, og semikolon skiller sett med ulik vekt.
- «Mal:» lager en mal, med sett × reps eller sett × tid.
- Det er den samme skrivemåten som Tråkk bruker i beskrivelsen på intervals.icu. En økt kan derfor flyttes til en annen enhet ved å lime inn beskrivelsen med datoen over.
- Øvelser Tråkk ikke kjenner, blir egne øvelser.
- Importerer du en økt med samme dato og navn på nytt, erstattes den forrige. Slik retter du en feil.
- Importerte økter mangler klokkeslett og varighet, og lastes derfor ikke opp til intervals.icu. De kan fjernes samlet fra det samme arket.

## På iPhone

Styrke virker i Safari. Legg Tråkk til på Hjem-skjermen (Del-knappen, så «Legg til på Hjem-skjerm»), så åpnes den som en egen app:

- Safari kan slette data for nettsider du ikke har brukt på sju dager. Appen på Hjem-skjermen har sin egen lagring og mister ikke historikken på den måten.
- Lagringen er atskilt fra Safari. Legg derfor inn API-nøkkelen i appen, og logg øktene der.
- Skjermen holdes våken mens økta pågår (i appen på Hjem-skjermen fra iOS 18.4).

Historikken ligger på enheten du trener på: det du logger på telefonen, vises ikke i Tråkk på Mac-en. Alt som er lastet opp, ligger på intervals.icu.

## Personvern

Tråkk har ingen egen server, ingen innlogging og ingen sporing. Alt lagres bare i nettleseren din: innstillinger, API-nøkkel, ruter, økter og planen som er hentet fra intervals.icu.

Data sendes bare hit:

- **intervals.icu**, når Tråkk henter planlagte økter eller laster opp en økt. Da sendes API-nøkkelen og øktfilen. Uten API-nøkkel kontakter Tråkk ikke intervals.icu, og fjerner du nøkkelen, slettes planen fra enheten.
- **OpenStreetMap, BRouter og Open-Meteo**, når du bruker Ruter. Da sendes kartutsnittet og punktene i ruten.

Siden laster ingen skrifttyper eller skript fra andre nettsteder, og en innholdsregel (CSP) i siden sperrer all annen kontakt. Under Innstillinger kan du slette alle data på enheten.

Denne koden er åpen, men ingen av dataene dine ligger i den.

## Tester

```
npm install
npm test                       # alt, tre deler om gangen
npm test -- tilkobling rulle   # bare noen deler
```

Delene er `sykkel`, `lop`, `styrke`, `iphone`, `nettbrett`, `tilkobling`, `rulle`, `knapper` og `import`.

Testene kjører appen i Chromium (Playwright) med simulerte Bluetooth-enheter. Enhetene oppfører seg som i Chrome: de kan falle ut, henge, svare feil eller tregt, og rulla svarer på hver kommando. Testene kontrollerer at Tråkk kobler til igjen, at ingen gamle verdier blir stående, og at rulla får riktig mål. De kontrollerer også klokke, automatisk lagring, historikk, henting av planlagte økter, opplasting, styrkeøkter fra første sett til opplasting, import og statistikk, og at FIT-filene kan leses av Garmins offisielle leser. I tillegg kontrollerer de øktvisningen på nettbrett, stående og liggende: at alt får plass uten rulling, stegpanelet og teksten fra økta.

Testene bruker ikke ekte utstyr. Endringer i Bluetooth-delen må også prøves med sensorene.

## Takk

Zwift Click-protokollen er basert på det åpne prosjektet SwiftControl/BikeControl av Jonas Bark.
Tymewear-protokollen er basert på det åpne prosjektet Tyme4All.
Kartet bruker Leaflet (BSD-lisens), som ligger i `vendor/leaflet`.
