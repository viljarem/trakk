# Tråkk

Treningsapp for sykkelrulle, tredemølle og styrketrening som kjører rett i nettleseren (Chrome eller Edge på Mac/PC, eller Chrome på et Android-nettbrett). Styrke og Planlegg virker også på mobil, iPhone inkludert.

- Styrer smartrulle via Bluetooth FTMS: ERG (fast watt) og stigning. Laget for Elite Suito-T, men skal virke med andre ruller som støtter FTMS
- Pulsbelte og wattmåler via standard Bluetooth. Sensorer som faller ut, kobles til igjen av seg selv
- Zwift Click (v1 og v2): + / − justerer watt (ERG) eller intensitet (økt), og girer i Stigning og på ruter
- Planlagte økter fra intervals.icu hentes av seg selv (i dag og sju dager fram), eller import av .zwo-filer
- Tersklene følger intervals.icu, så de er like på alle enhetene dine
- Ruter tegnet i kart, med motstand etter terreng og virtuelle gir (Click eller Di2)
- Tymewear VitalPro: VE og pustefrekvens live, med Tyme-soner og tid i sone. Tersklene fra Tymetesten kan bli egne soneprofiler på intervals.icu
- Forside med sykkel, løp og styrke, med neste planlagte økt for hver, og «Planlegg»
- Planlegg: kalender, øktbygger for sykkel, løp, svøm og styrke, bibliotek, treningsplaner du kan fortsette på mens de pågår, konkurransedag, og CTL framover. Sendes til intervals.icu, og derfra til klokka. «Spør Claude» gir deg et ferdig spørsmål om planen
- Styrke og kjerne: logg settene mens økta går, med pausetid, tidtaker for planke og lignende, hva du løftet sist og forslag til neste vekt. En figur i bevegelse viser hvordan hver øvelse gjøres
- Styrkeøktene følger med på alle enhetene dine med samme API-nøkkel, og en lagret økt kan rettes
- Statistikk per øvelse, og import av tidligere styrkeøkter fra tekst
- Løpemodus for mølle uten Bluetooth: Stryd gir fart, kadens og watt (ellers stiller du farten selv), med tempo, km-tider, løpeøkter fra intervals.icu og tale ved intervallbytte
- Øktvisning: alt du trenger underveis på én skjerm, også på nettbrett, stående eller liggende. Nedtelling for steget, drag igjen, neste steg og tekst fra økta, avvik fra målet i ringen, og graf der puls og pust ligger i skraverte soner, så du ser om du er i I3 eller nær VT2
- Økta lagres underveis og kan hentes fram igjen etter krasj eller omlasting
- Historikk over alle økter, med oppsummering per drag
- Ferdige økter lastes automatisk opp til intervals.icu som FIT-fil (med pustedata og runder). Er du uten nett, eller er intervals.icu nede, prøver Tråkk til det går. Filen kan også lastes ned. Øktene får merket «Tråkk», så de er lette å finne igjen

## Bruk

Åpne siden i Chrome eller Edge. Safari og Firefox støtter ikke Web Bluetooth. Styrkemodusen trenger ikke Bluetooth og virker i alle nettlesere.
Velg sykkel, løp, styrke eller Planlegg på forsiden. «‹ Tråkk» øverst tar deg tilbake dit, når ingen økt pågår.
Legg inn FTP og intervals.icu API-nøkkel under Innstillinger. De åpnes med tannhjulet på forsiden, eller som fane inne i Sykkel, Løp og Styrke. Nøkkelen kan også legges inn med «Legg inn nøkkel» i Planlegg. Nøkkelen lagres bare lokalt i nettleseren. Under feltet står det om intervals.icu godtok den.

- Tråkk kan stå åpen i flere faner. En endring i innstillingene i den ene gjelder også i den andre.
- Tilbake-knappen i nettleseren, og på Android, går til forsiden og ikke ut av Tråkk. Mens en økt går, blir du stående i økta.
- Et tallfelt tar bare imot tall som gir mening. Skriver du noe annet, sier Tråkk hva feltet tåler, og det gamle tallet blir stående.
- Versjonen står under Innstillinger. Finnes det en nyere versjon, står det på forsiden: trykk «Oppdater», så lastes den. Alt som er lagret på enheten, blir liggende.

Tastatur: ↑/↓ juster, shift for større steg, mellomrom start/pause, V øktvisning av/på.

## Sensorer

Trykk på en sensor øverst, og velg den i listen nettleseren viser. Nettleseren husker ikke valget, så sensorene velges på nytt når siden er lastet på nytt.

- **Grønn prikk:** tilkoblet. Trykk på sensoren for å se navn og batteri, eller for å koble den fra.
- **Oransje prikk:** Tråkk kobler til, eller har mistet kontakten. Tråkk prøver igjen til sensoren er tilbake, også når den har vært borte lenge. Så lenge viser flisen «–», og økta lagres uten tall fra den sensoren. Sekundene uten watt teller ikke med i snittet.
- **Grå prikk:** ikke valgt. Får Tråkk ikke kontakt med en sensor du velger, står det hva du kan prøve.
- Faller wattmåleren ut, brukes watt fra rulla, og omvendt. Faller Stryd ut, fortsetter løpeøkta med farten du hadde, og i et steg med tempomål med farten i målet. Tråkk sier hvilken fart den regner med.
- Tar ikke rulla imot en bratt stigning, sender Tråkk høyst 15 eller 10 prosent til den.
- Bare én app om gangen kan styre rulla. Nekter den Tråkk å styre, vises watt og kadens likevel, og Tråkk tar over når den andre appen har sluppet den.
- Under «Ruter» ligger tolv kjente ruter klare, fra Atlanterhavsveien til Stelvio. Tiden regnes ut fra FTP og vekten din. Veiene og høydene ligger i Tråkk, så ingen karttjeneste må beregne dem. Kartbildet hentes fra OpenStreetMap. Høydene i Norge er Kartverkets. I utlandet er de grovere, så korte, bratte kneiker blir slakere enn i virkeligheten.
- Slutter en rute der den starter, velger du antall runder ved profilen. Du kan legge til og ta bort runder underveis.
- I pause og når økta er over, går rulla i ERG ned til høyst halvparten av FTP. I Stigning og på ruter blir det flatt. Når du fortsetter, får den målet tilbake.
- Skjermen holdes våken mens økta går. Den holdes også våken i et kvarter etter siste trykk i en pause, og før start når en sensor er koblet til, eller øktvisningen eller fullskjerm er på.
- Click v1 er én knapp. Kobler den til uten å sende trykk, er fastvaren trolig eldre enn 1.1.0, og oppdateres i Zwift Companion. Click v2 er to løse knapper: Tråkk bruker den høyre, der + øker og B senker. Den venstre er låst av Zwift, og vises ikke i listen.
- Trykk på «Click» øverst når den er tilkoblet, så ser du om trykkene kommer fram, og hva du kan gjøre hvis de ikke gjør det.
- Med Click eller Di2 girer du i Stigning, på ruter og i frie steg. I ERG endrer knappene watt, og i en økt intensiteten.
- Click og Di2 legger seg til å sove når de ikke brukes. Trykk én gang for å vekke dem, så er de tilbake etter et øyeblikk.
- På Android glemmer Chrome en sensor som har vært borte i noen minutter. Trykk på den og søk på nytt.

Virker en sensor ikke som den skal, trykk «Kopier logg» nederst under Innstillinger rett etterpå. Loggen viser hva sensorene svarte. Den blir på enheten til du limer den inn et sted, og inneholder ikke API-nøkkelen.

## Planlegg

Kalenderen viser det som er planlagt og det som er gjort, uke for uke, med tid per idrett. Med API-nøkkelen lagt inn hentes kalenderen din fra intervals.icu. Uten nøkkel virker alt på enheten, og kan sendes senere.

**Trygg redigering.** Alt du endrer, ligger som et utkast på enheten til du trykker «Se over». Der står nøyaktig hva som blir nytt, endret og fjernet, og hver endring kan angres. Først når du trykker «Send», endres noe på intervals.icu. Er en økt endret der i mellomtiden, stopper Tråkk og viser det. Blir forbindelsen borte underveis, kan du prøve igjen uten at noe legges inn to ganger. Tråkk kontrollerer at øktene ble lest riktig, og viser feil fra klokka på økta. Står Tråkk åpen i flere vinduer, følger utkastet og notatene med i alle, og det du gjør i ett, blir ikke borte om et annet sender samtidig. Et ark som står åpent, regnes ut på nytt før noe endres.

- **Én økt:** trykk + på en dag. Skriv økta kjapt («15 min I1, 4 x 8 min I3 p 2 min, 10 min I1»), start med et forslag, eller sett den sammen av steg. Lengde og innsats kan dras rett i grafen. «Åpne økta» gjør økta klar på rulla eller mølla, og ▶ starter den. En styrkeøkt begynner med «Start nå».
  - Kjappskrivingen leser også «10 x 400 m på 1:30 p 60 s», «6 x 30/30», «1 t 15 rolig» og fart som «5 km 4:30/km». To nabosoner kan skrives sammen («4 x 8 min I3–I4»), og pausen kan stå før eller etter innsatsen. Prosent er av terskelen, eller av makspuls når det står («85–90 % av makspuls»). Målet kan stå først («I4: 6 x 3 min») eller for seg selv etter et komma («60 min I2, 90 rpm»). «p 90» er sekunder og «p 3» er minutter.
  - Det Tråkk ikke forstår, står som «Forstår ikke», så ingenting blir gjettet eller borte. Det gjelder også det som kan bety to ting («2 x 20 min p 15»), det som bare er telt («6 stigningsløp»), en del av steget foran («2 t, siste 30 min I3»), avgangstider i svøm, og prosent og watt på samme drag («10 min 80 % 250 W»). Flere sett rundt et sett («3 sett 10 x 40/20»), soner langt fra hverandre og rampe setter du sammen av steg i stedet.
  - I svøm blir ord som bein, pull, padler og teknikk med i teksten på steget.
  - Navnet lages av innholdet, som «3 × 12 min I3 + 6 × 30/30 s I5», til du skriver et eget.
  - Et tall byggeren ikke kan bruke, endrer ingenting, og «Ferdig» lagrer ikke før feltet er rettet.
- **Svøm:** skriv eller velg meter, antall, fart, hvile, svømmeart og utstyr. Tråkk skriver riktig tekst for intervals.icu, med bassenglengden, og legger farten i teksten så den vises på klokka.
- **Styrke:** trykk på en muskel på figuren, så får du øvelsene som trener den. Figuren viser hva økta dekker, og hva som mangler. Du kan også skrive eller lime inn øvelsene som tekst, én per linje, og hver øvelse kan ha vekt, pause og en merknad. Varigheten følger øvelsene til du setter den selv. Endrer du en økt som ligger likt flere uker framover, spør Tråkk om de også skal endres.
- **Brick:** sykkel og løp rett etter hverandre. De to flyttes sammen, også når du endrer dagen i byggeren.
- **Kalenderen:** dra økter mellom dager (hold inne på berøringsskjerm, når siden står stille), eller bruk «Flytt til …». En hviledag skyver øktene til første ledige dag, og ved ferie eller sykdom velger du om øktene skal flyttes, tas bort eller bli stående. Tråkk sier fra om to harde dager på rad, tung beinstyrke dagen før en hard økt, og uker som øker for mye: over 30 % mer belastning enn snittet av de tre ukene før, og minst 20 % over den tyngste av dem. Perioder i årshjulet åpnes med et trykk, og lange oppføringer fra kalendere du abonnerer på, står på hver av dagene.
- **Bibliotek:** egne økter, favoritter, styrkemaler, standardøkter og øktene fra mappene dine på intervals.icu. Dra dem inn i kalenderen, eller legg dem rett i planen du har åpen.
- **Planer:** velg mål og dato, så regnes planen bakover i grunntrening, bygging og nedtrapping. «Dupliser», ved hver plan i lista og inne i planen, gir deg en egen kopi av en plan, også en som er delt med deg, og den kan du bygge videre på. En delt plan endres aldri. Dine egne planer kan også endres der de ligger: bare det du har endret, sendes, og først når du har sett over. Uker kan kopieres, settes inn og tas ut. Velg når planen starter, så vises jobb og andre kalendere du abonnerer på i intervals.icu, ferie og konkurranser på dagene mens du bygger. Planen legges i kalenderen fra uka du velger, eller slik at den slutter på en bestemt dato, og kan tas ut igjen samlet.
  - Timene går jevnt opp mot toppen, med tre uker opp og én lett. De øker aldri mer enn ti prosent fra den siste fulle uka, og ikke i den første fulle uka av en ny periode, for da blir øktene hardere. Nedtrappingen regnes i dager fram mot konkurransen. Veiviseren viser timene per idrett, og legger styrke etter en hard økt, aldri tung beinstyrke dagen før intervaller.
  - Velger du to styrkeøkter i uka, bruker planen to maler. I lette uker og i nedtrappingen blir det færre sett, og den siste uka før en konkurranse har ingen styrke. «Tøm uka» gir deg en tom uke å sette sammen selv.
  - Kalenderen sier fra når tung beinstyrke havner dagen før intervaller, tett på en konkurranse eller to dager på rad. Tung er fire sett eller mer for beina. Merker du økta «lett», varsles det ikke.
  - Starter planen i uka du er i, legges ikke øktene på dagene som er passert, inn. Står konkurransen alt i kalenderen den dagen, legges den ikke inn en gang til.
  - Angrer du etter at planen er lagt i kalenderen eller lagret, åpnes planen igjen, så ingenting er borte.
  - En plan du begynner på én enhet, kan fortsettes på en annen når den er lagret og sendt. Til da finnes den bare der du laget den, og det står i planen, i lista og på forsiden. Lista hentes på nytt når du åpner Planer eller en plan, og når du kommer tilbake til Tråkk. Notatet og startdatoen følger ikke med.
  - Ved ferie eller sykdom beholder «Skyv alt» ukedagene, og lar de siste fjorten dagene før konkurransen stå.
- **Pågående planer:** en plan som ligger i kalenderen, står øverst under Planer, med hvor langt du er kommet. Åpne den, bygg videre, og trykk «Oppdater kalenderen».
  - Bare det som er nytt, endret eller tatt ut av planen, blir endret i kalenderen. Det som er gjort eller passert, røres ikke.
  - Har du flyttet, endret eller tatt ut en økt i kalenderen selv, blir den stående. Er den samme økta også endret i planen, velger du hvilken som gjelder.
  - Du kan legge inn bare de første ukene, for eksempel til og med uke 4, og resten når de er klare. Tråkk foreslår ukene du har jobbet med siden sist.
  - Er planen skjøvet hele uker i kalenderen, kommer de neste ukene rett etter. Går den da forbi konkurransen, sier Tråkk hvor mange uker du bør ta bort.
  - En økt du legger til i kalenderen underveis, kan tas med i planen. Da gjelder «Ta ut» den også.
  - Koblingen ligger på enheten. På en annen enhet, og for planer som ble lagt inn før versjon 1.1, finner Tråkk planen ut fra øktene som ligger der. Er noe ulikt, spør den før den endrer. Uker som er lagt inn fra en annen enhet, kjennes igjen, så de ikke blir doble, og kalenderen hentes på nytt når du kommer tilbake til Tråkk.
- **Notat:** en lapp til deg selv, med enkel Markdown og huskeliste, for det du tenkte mens du planla. Ett for hver plan, og ett for kalenderen. Det lagres av seg selv, ligger bare på enheten og sendes aldri. Dupliserer du planen, blir notatet med.
- **CTL og ATL:** grafen under ukene viser CTL (kondisjon) og ATL (tretthet) framover, og hver uke viser CTL ved slutten av uka. Tallene fram til i går kommer fra intervals.icu. Derfra regnes det på samme måte som der, med belastningen av det som er planlagt, og på nytt når du flytter, endrer eller tar bort en økt. Økter uten beregnet belastning, som styrke, teller ikke med. Pek på eller dra langs grafen for å lese av en dag.
- **Konkurransedag:** mål per etappe, bytter, tid underveis og en ernæringsplan med tidspunkt for drikke og gel. Farten som foreslås på sykkel, er regnet fra FTP og vekt på flat vei, og er et utgangspunkt du retter selv. Det du skriver selv i beskrivelsen, blir stående som notat.
- **Soner:** I1–I5 (skalaen til Olympiatoppen) med egen terskel for hver idrett. Tersklene følger intervals.icu (se «Terskler»). Har du skrevet inn et annet tall selv, vises begge, og du velger. CSS for svøm kan regnes ut fra 400 og 200 meter.
- **Merker:** øktene merkes lett, moderat eller hard ut fra tiden i sonene. Du kan velge merket selv. Det lagres som en tag på intervals.icu.
- **Spør Claude:** velg om Claude skal se over planen, justere den etter formen, fylle ledige dager eller se på de siste sju dagene. Tråkk skriver spørsmålet, kopierer det og åpner Claude. Der må intervals.icu være koblet til, for Claude henter tallene derfra selv. Send derfor endringene dine først.

For å få øktene på en Garmin-klokke, må Garmin Connect være koblet til på intervals.icu, med planlagte økter slått på. Svømmeøkter med målfart krever at terskelfarten (CSS) er lagt inn der. Den kan lagres fra Soner i Tråkk.

En økt som Tråkk leser annerledes enn intervals.icu, åpnes som tekst, og det Tråkk ikke forstår, blir stående urørt. Svarer ikke intervals.icu innen et halvt minutt (ett minutt når noe sendes), sier Tråkk fra, og du kan prøve igjen.

## Planlagte økter

Planlegg øktene i Tråkk eller på intervals.icu. Når API-nøkkelen er lagt inn, henter Tråkk øktene fra i dag og sju dager fram av seg selv: når appen åpnes, når du kommer tilbake til den, og når du går til forsiden. Forsiden viser neste økt for hver sport, og inne i Sykkel og Løp ligger dagens økt klar i stegpanelet: trykk på den, og så ▶. «Hent fra intervals.icu» under Økter henter på nytt med en gang.

- Tråkk husker planen på enheten, så den finnes også uten nett så lenge siden står åpen. Selve siden må hentes med nett.
- En planlagt økt du har gjort i Tråkk, merkes «gjort» og kobles til planen når den lastes opp.
- Sykkel- og løpeøkter bør ha steg, fra Planlegg eller økteditoren på intervals.icu. En økt uten steg, bare med navn og varighet, kjøres fritt i den planlagte tida. Styrkeøkter leses fra beskrivelsen, med én øvelse per linje.
- Et fritt steg i en sykkeløkt kjøres som flat vei: girene virker, og du styrer watten selv. Det samme gjelder steg med et mål rulla ikke kan styre etter, som puls. Da står målet som tekst i steget.
- Et steg i meter gjøres om til tid: på sykkel med farten watten gir på flat vei, og i løp med farten i målet. Steg uten tid og distanse, som «til du trykker runde», hoppes over.
- Ber steget om en tråkkfrekvens, vises den i kadensflisa og leses opp.

## Terskler

Med API-nøkkelen lagt inn følger tersklene det som står på intervals.icu, så de er like på alle enhetene dine. Det gjelder FTP og terskelpuls på sykkel, terskeltempo, terskelwatt og terskelpuls på løp, CSS på svøm, og VE-tersklene når du har laget soneprofil (se «Tyme-soner»). De hentes samtidig med øktene, og Tråkk sier fra når noe er endret.

- Et tall du skriver inn i Tråkk, gjelder bare på den enheten, og blir stående til det samme tallet endres på intervals.icu. «Hent terskler fra intervals.icu» under Innstillinger tar tallene derfra med en gang.
- Tersklene byttes aldri av seg selv mens en økt pågår.
- Mål i prosent følger terskelen. Faste mål, som 200 W, står der de sto.
- Sonene i øktene er også de samme som der. Står det «Z2» i en løpeøkt, bruker Tråkk grensene du har for sone 2 i løping på intervals.icu, og styrer etter midten av den. Det gjelder watt, tempo og puls.
- Fargen på et steg viser hvor hardt det er på skalaen I1–I5, og er den samme i Planlegg, i øktlista og i grafen mens du kjører. Endrer du grensene under Soner i Planlegg, følger fargene med. Frie steg på rulla, for eksempel med mål i puls, er grå.
- Har du satt en egen innendørs-FTP på intervals.icu, er det den som gjelder i Tråkk.

## Ruter

Klikk i kartet, så legges ruten langs veiene mellom punktene. Slår du av «Følg veier», blir det rette streker. Du kan også importere en GPX-fil.

- Høydene i Norge er Kartverkets terrengmodell. Den viser bakken under en bru og over en tunnel, så der retter Tråkk høydene etter veien.
- Utenfor Norge er høydene grovere. Der blir profilen best med en GPX-fil som har egne høyder. De brukes som de er.
- Rutetjenesten drives av foreningen FOSSGIS og er gratis. Den kan være opptatt eller borte en stund. Da prøver Tråkk noen ganger, og sier fra hvis det ikke går.
- Når ruta er syklet, stopper klokka på målstreken, så turen blir så lang som ruta. «Sykle videre» fortsetter fritt.
- FOSSGIS krever at den som driver siden, står med e-postadresse i appen. Lager du din egen utgave, bytter du den i `index.html` (søk etter `.mail`).

## Øktvisning

Når du trykker Start, går Tråkk over i øktvisning: tallene, grafen og knappene får plass på én skjerm, og menyer og lister skjules. Knappen nederst til høyre (eller V) slår den av og på, og knappen øverst til høyre gir fullskjerm. Visningen lukkes av seg selv når økta er lagret. «Avslutt» spør om du vil lagre, fortsette eller forkaste økta. Forkaster du, lagres ingenting og ingenting lastes opp.

- Stegpanelet viser tida som er igjen av steget og hva steget er, som «Terskel 2 av 5» eller «Pause · 3 drag igjen». En strek per drag viser hvor mange som er gjort, og draget du er i, fylles etter hvert. Nederst står neste steg med varighet og mål. De siste fem sekundene blir panelet oransje.
- Tråkk leser opp neste steg ti sekunder før det starter og piper de tre siste sekundene. Hopper du over et steg med «Neste», leses det nye steget opp.
- Tekst fra økta: beskrivelsen står over grafen (trykk på den for å lese alt), og tekst på steget står i stegpanelet og leses opp. Fra intervals.icu er det beskrivelsen og teksten på stegene, og fra .zwo-filer beskrivelsen og tekstmeldingene.
- Ringen viser hvor langt du er kommet i draget (eller kilometeren, eller ruta). Tallet skifter farge når du ligger under eller over målet, og linjen under sier hvor mye.
- Flisene viser snitt og maks underveis.
- Grafen har planen som flater og det du faktisk gjør som linje. Under ligger puls og pust i skraverte soner. Hold pekeren over grafen for å lese av verdiene og sonene på et tidspunkt.
  - Pulsen er den smale linja og leses mot I1–I5, i prosent av terskelpulsen (83, 94, 100 og 106 %). Pusten er den brede linja og leses mot Tyme-sonene, med VT1 og VT2 som stiplede linjer.
  - De fem sonene er like høye, og terskelpuls og VT2 ligger på samme linje, øverst i sone 3. Skalaen er derfor ikke jevn, men grensene står med tall: bpm til venstre og L/min til høyre. Pulsflisen viser også sonen du er i.
  - Sykkel og løp har hver sine terskler. Legg dem inn under Innstillinger mens du er i den idretten det gjelder. Terskelpulsen hentes fra intervals.icu (se «Terskler»), og VE-tersklene står i Tyme-appen (se «Tyme-soner»). Uten terskler vises målingen som en vanlig linje uten soner.
- Nettbrett har egne oppsett for stående og liggende skjerm. Liggende, der Chrome tar mye av høyden, blir topplinja og knappene mindre så grafen får plass, tittelen flyttes opp i topplinja, og planen blir en smal stripe over sonene. Fullskjerm, eller Tråkk lagt til på startskjermen, gir mest plass.

## Tyme-soner

intervals.icu har soner for puls, watt og tempo, men ikke for pust. Tersklene fra Tymetesten legger du derfor inn i Tråkk: gå til Innstillinger i sykkel eller løp, og trykk «Lag soneprofil på intervals.icu». Der er samme tabell som i Tyme-appen, med Endurance, VT1, VT2 og Topp Z4 bortover, og VE, puls og tempo (watt på sykkel) nedover. En rad du ikke har, lar du stå tom.

- VE gir sonene i Tråkk. Med API-nøkkel blir hver rad også en egen soneprofil på intervals.icu, med navn som «Tyme løp VE». Den er privat og slås på for den ene idretten. De vanlige sonene og tersklene dine der endres ikke, og heller ikke andre soneprofiler du har.
- Sender du nye tall etter neste test, byttes grensene i de samme profilene. Navn og farger du har endret på intervals.icu, beholdes.
- De andre enhetene dine henter VE fra profilen av seg selv, så du slipper å skrive tallene inn på hver enhet.
- Egne soneprofiler krever at du er Supporter på intervals.icu. Tid i sonene regnes ut når en økt analyseres, så eldre økter må analyseres på nytt der.
- En lenke kan ha med tallene: `#tyme=run&ve=60,80,100,120&puls=125,145,165,175&tempo=6:30,5:10,4:20,4:05`, eller `#tyme=bike` med `watt`. Den åpner tabellen ferdig utfylt. Ingenting lagres eller sendes før du trykker, og tallene sendes ikke til nettstedet.

I FIT-fila har pusten de samme feltnavnene som i Tymewears egne filer (`tyme_minute_volume`, `tyme_tidal_volume` og `tyme_breath_rate`). intervals.icu kjenner igjen VE på navnene, så de må ikke endres.

## Løping på mølle

Velg «Løp» på forsiden. Koble til Stryd, pulsbelte og eventuelt pustesensoren.
Terskeltempo, terskelwatt og terskelpuls hentes fra intervals.icu (se «Terskler»). Uten API-nøkkel legger du dem inn under Innstillinger.
Uten Stryd bruker Tråkk farten du stiller inn med + / −, også i wattsteg. I en økt med tempomål viser Tråkk hvilken fart du skal stille mølla på, både for steget du er i og for det neste.
Et Android-nettbrett i Chrome ved mølla fungerer fint, stående eller liggende.
Økta lastes opp som løping fra Tråkk, så ikke lagre den samme økta på klokka også.

## Styrke og kjerne

Velg «Styrke» på forsiden. Start fra en mal, for eksempel den ferdige beinøkta «Ettbeins beinstyrke», fra en styrkeøkt du har planlagt på intervals.icu, eller med en tom økt der du velger øvelsene underveis.

- Bildet ved hver øvelse viser stillingen. Trykk på det, så beveger figuren seg, med et kort råd om utførelsen. Musklene som jobber mest, er blå.
- Hver øvelse viser hva du gjorde sist, og et forslag til i dag. Klarte du målet i alle arbeidssettene, går vekta opp ett steg (2,5 kg, kan endres under Innstillinger). Er steget mer enn ti prosent av vekta, øker repsene først. Uten vekt foreslås én rep mer, og i tidsøvelser fem sekunder mer. Er målet et annet antall reps enn sist, regnes vekta om.
- Er det mer enn tre uker siden sist, foreslås det samme som sist. Etter åtte uker begynner du ti prosent lettere.
- Kryss av settet når det er gjort. Pausen starter av seg selv, og når den er over, piper Tråkk og sier hva som er neste. Planke og andre tidsøvelser har egen tidtaker med fem sekunders nedtelling. Er øvelsen per side, får du fem sekunder til å bytte, og så samme tid en gang til.
- Trykk på nummeret foran et sett for å merke det som oppvarming. Da teller det ikke som arbeidssett.
- Tar du øvelsene i en annen rekkefølge, følger «neste» med: videre i øvelsen du sist krysset av i, så øvelsene etter den, og til slutt de du hoppet over. Forslaget til neste gang går bare opp når alle settene som var planlagt, er gjort.
- Statistikk viser beste resultat for hver øvelse: anslått 1RM for øvelser med vekt, flest reps med kroppsvekt, og lengste tid. Trykk på en øvelse for å se utviklingen over tid og alle gangene. Under en økt kommer du dit ved å trykke på navnet til øvelsen.
- I «Pull-ups med avlastning» skriver du hvor mange kilo apparatet hjelper med. Det vises som −20 kg, teller ikke som volum, og mindre avlastning enn før er rekord.
- Mangler en øvelse, lager du den selv. Den låner figuren til den øvelsen navnet ligner på, og du kan velge en annen, eller ingen. Maler lages og endres under Økter, og en ferdig økt kan lagres som mal.
- I en økt planlagt på intervals.icu legges øvelsene inn av seg selv når de står på hver sin linje, som «Knebøy 3x5 @ 70 kg», «Planke 3x45s» eller «Planke 3x1:30». De vanlige måtene å skrive det på blir forstått, også «3 sett à 10 reps», «60 kg x 8 x 3», «8, 8, 6», «Planke 1:30 x 2» og «3-4 sett», med pause og «per side». Et spenn i vekta («60-70 kg») begynner på det laveste. Tre tall leses som «60x8x3» (vekt × reps × sett) eller «3x8x60» (sett × reps × vekt). Det som ellers står på linja, som «(tempo 3-1-1)», vises under navnet på øvelsen mens du trener.
- Økta lagres underveis og hentes fram igjen hvis siden lukkes.
- Når du avslutter, kan du gi økta en RPE fra 1 til 10. Økta lastes opp til intervals.icu som styrketrening: settene ligger i FIT-fila, og en oppsummering står i beskrivelsen.
- Volumet (vekt × reps) regnes som på intervals.icu: et sett per side telles én gang.

Pulsbelte kan kobles til i Chrome på Mac, PC eller Android, og da kommer pulsen med i økta.

### De samme øktene på alle enhetene

Med API-nøkkelen lagt inn hentes styrkeøktene Tråkk har lastet opp, tilbake fra intervals.icu. «Sist», forslag, rekorder og statistikk er derfor de samme på telefonen, nettbrettet og Mac-en. Det skjer når appen åpnes og når du kommer tilbake til den, og med «Hent fra intervals.icu» i Styrke. Øktene blir liggende på enheten, så «Sist» virker også uten dekning, så lenge Tråkk alt er åpen.

- **Rett økta** i oppsummeringen endrer navn, sett, oppvarming og RPE, også lenge etterpå. Rettelsen skrives i beskrivelsen på intervals.icu, og kommer fram på de andre enhetene. Er du uten nett, sendes den senere. Settene i FIT-fila på intervals.icu blir stående slik de ble logget.
- Tråkk leser linjene over «15 sett · RPE 3» i beskrivelsen. Retter du dem på intervals.icu, gjelder det også i Tråkk. Det du skriver under, blir stående.
- Slettes økta på intervals.icu, blir den borte der den er hentet. På enheten den ble logget på, ligger den igjen, men teller ikke i statistikken. Sletter du den i Tråkk, gjelder det bare den enheten.
- Økta som pågår, og økter du har importert fra tekst, blir på enheten.
- Styrkeøkter fra klokka eller andre apper blir ikke hentet.

### Malene dine i biblioteket på intervals.icu

Malene du lager eller endrer, lagres som styrkeøkter i mappa «Tråkk» i biblioteket på intervals.icu (eller «Tråkk styrke», hvis du har en mappe med det navnet), og finnes derfor i Styrke på alle enhetene. De tre som følger med, sendes bare hvis du endrer dem. Malene er de samme i Styrke og under «Bibliotek» i Planlegg, og kan endres og slettes begge steder.

- Hver øvelse står på sin egen linje: `- Knebøy 3x8 60 kg pause 120 s (rolig ned)`. Retter du økta på intervals.icu, følger malen etter. Linjer over øvelsene vises som merknad øverst i økta, og overskrifter mellom dem beholder plassen.
- Sletter du en mal, spør Tråkk om den skal bort overalt eller bare på denne enheten. Slettes økta på intervals.icu, blir malen borte på alle.
- Uten nett lagres malen på enheten og sendes senere. Er den endret på to enheter, gjelder det som ble gjort sist. En mal intervals.icu ikke tar imot, er merket med at den ikke er lagret der.
- Lager du en mal med et navn du har fra før, velger du om den gamle skal erstattes.
- Egne øvelser følger med, med type, muskler og figur. De står i beskrivelsen av mappa.
- Styrkeøkter i de andre mappene dine vises også i Styrke når Tråkk forstår alle linjene i dem. De endres ikke herfra. Økter som andre har delt, vises bare i Planlegg.

### Importere tidligere økter

Velg «Importer økter» under Historikk, og lim inn teksten eller velg en tekstfil. Tråkk viser hva den har forstått, og hvilke linjer som ikke er med, før noe lagres. Teksten tolkes på enheten, og øktene sendes ingen steder. En mal i teksten lagres som de andre malene dine.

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
- Det er den samme skrivemåten som Tråkk bruker i beskrivelsen på intervals.icu. En økt kan derfor også limes inn, med datoen over.
- Øvelser Tråkk ikke kjenner, blir egne øvelser.
- Importerer du en økt med samme dato og navn på nytt, erstattes den forrige. Slik retter du en feil.
- Importerte økter mangler klokkeslett og varighet, og lastes derfor ikke opp til intervals.icu. De kan fjernes samlet fra det samme arket.

## På iPhone

Styrke og Planlegg virker i Safari. Legg Tråkk til på Hjem-skjermen (Del-knappen, så «Legg til på Hjem-skjerm»), så åpnes den som en egen app:

- Safari kan slette data for nettsider du ikke har brukt på sju dager. Appen på Hjem-skjermen har sin egen lagring og mister ikke historikken på den måten.
- Lagringen er atskilt fra Safari. Legg derfor inn API-nøkkelen i appen, og logg øktene der.
- Skjermen holdes våken mens økta pågår (i appen på Hjem-skjermen fra iOS 18.4).

Styrkeøktene følger med mellom enhetene (se «De samme øktene på alle enhetene»). Historikken for sykkel og løp ligger på enheten du trener på. Alt som er lastet opp, ligger på intervals.icu.

## Personvern

Tråkk har ingen egen server, ingen innlogging og ingen sporing. Alt lagres bare i nettleseren din: innstillinger, API-nøkkel, ruter, økter, utkast og det som er hentet fra intervals.icu.

Data sendes bare hit:

- **intervals.icu**, når Tråkk henter kalenderen, planene, tersklene, styrkeøktene, styrkemalene og CTL og ATL, laster opp en økt, merker den eller retter den, når du lager, endrer eller sletter en styrkemal, og når du sender noe fra Planlegg eller Tyme-soner. Da sendes API-nøkkelen og det du sender. Uten API-nøkkel kontakter Tråkk ikke intervals.icu, og fjerner eller bytter du nøkkelen, slettes øktene, kalenderen og planene som er hentet derfra. Økter du har logget på enheten, blir. Tersklene blir stående.
- **OpenStreetMap, FOSSGIS og Kartverket**, når du bruker Ruter. OpenStreetMap får kartutsnittet, FOSSGIS får punktene du setter, og Kartverket får punkter langs ruten for å finne høydene. De ser også hvilket nettsted kallet kommer fra. OpenStreetMap og FOSSGIS krever det.

«Spør Claude» åpner claude.ai med teksten du ser i arket. Tråkk legger ikke ved økter, tall eller nøkkel.

Opplesingen bruker en norsk stemme som ligger på enheten, når den finnes. Ellers bruker den stemmen nettleseren velger, og den kan sende teksten som leses, til leverandøren sin. Opplesing slås av under Innstillinger.

Siden laster ingen skrifttyper eller skript fra andre nettsteder, og en innholdsregel (CSP) i siden sperrer all annen kontakt. Under Innstillinger kan du slette alle data på enheten. Notatene i Planlegg ligger bare der, så de er borte når dataene slettes.

Denne koden er åpen, men ingen av dataene dine ligger i den.

## Tester

```
npm install
npm test                       # alt, tre deler om gangen
npm test -- tilkobling rulle   # bare noen deler
```

Delene er `sykkel`, `ruter`, `kjente`, `runder`, `hoyder`, `lop`, `styrke`, `iphone`, `nettbrett`, `soner`, `tyme`, `terskler`, `oktsoner`, `tilkobling`, `rulle`, `knapper`, `clickhjelp`, `import`, `flyt`, `maler`, `linjer`, `forslag`, `figurer`, `styrkesky`, `styrkeplan`, `malplan`, `kjerne`, `ape`, `claude`, `planlegg`, `bygger`, `plansending`, `planer`, `planretting`, `dupliser`, `egenplan`, `kalenderplan`, `pagaende`, `utkastplan`, `notatctl`, `planmobil`, `uttover`, `ramme`, `toenheter`, `ferieplan`, `tovinduer`, `vinduplan`, `dagensokt`, `styrkekryss`, `knappekryss`, `faner`, `motor`, `maskin`, `logg`, `ettersyn`, `opplasting`, `bruk` og `ettersynplan`.

Testene kjører appen i Chromium (Playwright) med simulerte Bluetooth-enheter. Enhetene oppfører seg som i Chrome: de kan falle ut, henge, svare feil eller tregt, og rulla svarer på hver kommando. Testene kontrollerer at Tråkk kobler til igjen, at ingen gamle verdier blir stående, og at rulla får riktig mål. De kontrollerer også klokke, automatisk lagring, historikk, henting av planlagte økter, opplasting, styrkeøkter fra første sett til opplasting, import og statistikk, og at FIT-filene kan leses av Garmins offisielle leser. I tillegg kontrollerer de øktvisningen på nettbrett, stående og liggende: at alt får plass uten rulling, stegpanelet og teksten fra økta.

Planlegg testes mot et liksom-intervals.icu (`tests/icu.js`) med oppdiktede økter. Det leser øktteksten på egen hånd, husker alt som sendes, og kan svikte underveis: tapt svar, brudd, for mange kall, og økter som avvises. En del av testene trykker tilfeldig rundt og kontrollerer at kalenderen etterpå er den samme begge steder. Pågående planer (`tests/gang.js`) prøves med flere tusen tilfeldige planer som endres både i planen og i kalenderen: kalenderen skal bli lik planen, uten at noe som er gjort, passert eller endret av deg, blir rørt. 20 000 tilfeldige økter skrives ut og leses tilbake for å se at de betyr det samme.

Sonene i grafen testes ved å lese bildet av den (`tests/soner.js`): ved 165 slag og terskel 170 skal punktet for pulsen ligge midt i I3. Soneprofilene (`tests/tyme.js`) testes mot det samme liksom-intervals.icu, med reglene nettsiden deres har for dem. Tersklene (`tests/terskler.js`) testes med flere enheter på samme konto: at alle får de samme tallene, at egne tall blir stående, og at ingenting byttes mens en økt pågår eller du skriver i et felt. Delen `oktsoner` ser at «Z2» gir det samme i øktlista, i økta og i Planlegg.

Ruter testes mot liksomtjenester (`tests/ruter.js`) som kan være trege, opptatt eller borte, og med oppdiktet terreng: bruer, tunneler, ferge, juv og riksgrense.

`tests/flyt.js` lar to enheter dele styrkeøkter: henting, retting, sletting, brudd, og 300 tilfeldige økter som skrives som tekst og leses tilbake.

`tests/styrke.js` tar måtene en øvelse kan skrives på, forslagene, strekfigurene og planlegging av styrke. Hver figur prøves gjennom hele bevegelsen: at armer og bein er like lange hele veien, at hender og føtter når fram dit de skal, at stanga går rett opp i markløft, og at ingen går gjennom gulvet.

`tests/ettersyn.js` holder på plass det som ble rettet i 1.1.10: opplasting når intervals.icu er nede lenge, full lagring, flere faner, planer som er halvt sendt, og tastatur i ark.

`tests/kryss.js` tar det som skjer på tvers: to enheter, to vinduer, svar som blir borte, en økt som går i to faner, ferie midt i en plan, og skjemaer som lukkes før de er lagret.

`uttover` ser økta fra setet: stegnavn, tråkkfrekvens, økter uten steg og oppsummeringen. Delene i `tests/v1.js` tar kantene rundt:

- `ramme`: økt uten data, forkast, tallfelt, nøkkelsjekk, snarveier, tilbakeknappen, versjonen, Planlegg på tregt nett eller etter en oppdatering, og opplasting som ble avbrutt
- `motor`: endret plan, terskelbytte midt i økta, frie steg med gir, fart per km, steg i meter, gjentak og opplesing
- `maskin`: bratt bakke, målstreken, lagrede ruter, rulle som faller ut og Stryd
- `logg`: plantekst, forslag, pauseknappen, neste sett, retting av et sett, per side, maler og import

`bygger` og `planretting` gjør det samme for øktbyggeren og planskjermene: tall som avvises, angre, konkurransen som alt står i kalenderen, og planer som starter i uka du er i.

Filene i `plan/` lastes først når de trengs. Kontrollsummen (SHA-256) av hver fil står i `index.html`, og nettleseren kjører ikke en fil som har et annet innhold enn siden er laget for. Kjør `npm run sum` etter endringer der. Testene sier fra hvis det er glemt.

Testene bruker ikke ekte utstyr, og ikke de ekte tjenestene. Endringer i Bluetooth-delen må også prøves med sensorene.

Klokka i testene går fortere enn den ekte. Kjøres de i minuttene før midnatt UTC (klokka ett eller to om natta i Norge), kan en del som henter økter for «i dag», feile uten at noe er galt. Kjør den delen en gang til.

## Takk

Zwift Click-protokollen er basert på det åpne prosjektet SwiftControl/BikeControl av Jonas Bark.
Tymewear-protokollen er basert på det åpne prosjektet Tyme4All.
Kartet bruker Leaflet (BSD-lisens), som ligger i `vendor/leaflet`, med kart fra OpenStreetMap. Rutene beregnes av Valhalla hos FOSSGIS e.V. Høydene i Norge er fra Kartverket (CC BY 4.0), og ellers fra høydemodellen i Valhalla.
Muskelfiguren bygger på react-native-body-highlighter av ELABBASSI Hicham (MIT-lisens). Lisensteksten står i `plan/figur.js`.
