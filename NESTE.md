# Neste versjon

Samleliste for det som skal gjøres etter 1.1.17. Nye ting legges til under «Innboks» og flyttes når de er avklart.

## Skal gjøres

### Teste gir og watt med Bluetooth-knapper

Prøves på ekte rulle, med Zwift Click eller Shimano Di2.

- [ ] Gir i Stigning på 0 %: ett trykk gir ett gir, og motstanden følger med
- [ ] Hold inne: girene løper videre, og stopper når knappen slippes
- [ ] Gir på en rute med bakke
- [ ] ERG i fri sykling: knappene endrer watt
- [ ] Planlagt ERG-økt: knappene endrer intensiteten
- [ ] Notere hvordan det kjennes: tyngde, avstand mellom girene, og tid fra trykk til motstand
- [ ] Rette det testen viser

Testes av brukeren. Rettes når svaret er kommet.

### Se over i 1.1.8 til 1.1.17

- [ ] Android-nettbrett: pulsbelte og Tyme kobler til uten å henge, også flere ganger på rad
- [ ] Styrkemalene er på plass etter at mappa er omdøpt til «Tråkk styrke»
- [ ] Løpeøkt med pulsmål og Stryd: watten er lett å lese på nettbrettet
- [ ] Android-nettbrett: skjermen holder seg våken fra pulsbeltet er koblet til, også før start
- [ ] Teknikken i strekfigurene: si fra om noe ser feil ut
- [ ] En mal laget på én enhet kommer fram på en annen
- [ ] «Rett økta» på en ekte økt: rettelsen kommer fram på intervals.icu
- [ ] Egne figurer til øvelser som ikke ligner på noen av de 89: lages når det kommer en beskrivelse eller en video

Testes av brukeren. Rettes når svaret er kommet.

## Større oppdatering, senere

### Laktat og laktatprofil

Del 1: legge inn laktat på dragene i en gjennomført økt.

- [ ] Skrive inn mmol/L per drag i oppsummeringen, også i ettertid
- [ ] Vises sammen med watt eller fart, puls og VE for draget
- [ ] Avklare: hvordan verdiene lagres på intervals.icu, og hva som blir liggende på enheten
- [ ] Avklare: også inntasting mens økta går, i pausen etter draget?

Del 2: laktatprofil fra en trinntest.

- [ ] Kurve med laktat mot watt eller fart, egen for sykkel og løp
- [ ] Beregnede terskler (LT1 og LT2), med metoden oppgitt
- [ ] Sammenligne med tidligere profiler
- [ ] Resultatet er et forslag. Soner endres ikke uten at du godkjenner

Må på plass før del 2 bygges:

- [ ] Testprotokoll: startbelastning, trinnhøyde, trinnlengde og når prøven tas
- [ ] Hvilelaktat, og hvilken måler og hvilket prøvested som brukes
- [ ] Metode for LT1 og LT2, og hvor mange trinn som minst trengs
- [ ] Et par gamle tester å kontrollere mot. Tallene legges ikke i prosjektet, som er åpent

## Innboks

Ting som dukker opp underveis.

- Lab (beta): finne lignende økter på intervals.icu og sammenligne dem, og senere følge utviklingen ved fast watt eller fart, med puls, VE og løpsøkonomi. Regelbasert, og sier fra når det er for få økter
- Laktat per drag: intervals.icu kan ha egne felt på intervaller. Sjekke om verdiene kan ligge der

## Venter

- Dagsform underveis i økta
- Testøkter som oppdaterer soner
- Regelbasert trener
- Planer som tilpasser seg form, søvn og HRV
- Innlogging og sikkerhetskopi
- Ferie fra midt i en uke til midt i neste, i en plan som er lagt inn delvis: «Skyv alt» flytter bare ukedagene du går glipp av. Legger du inn resten av planen etterpå, kan to like økter havne på samme dag. Avventer: tilpassing dag for dag dekker det meste

## Ferdig i 1.1.17

- Henger tilkoblingen til en sensor, prøver Tråkk på nytt etter ti sekunder, og etter femten når sensoren er koblet til uten å svare
- Kommer tilkoblingen først etter at Tråkk har gitt opp, slippes sensoren, så den kan finnes igjen
- Raske trykk på sensorene åpner bare én søkeliste

## Ferdig i 1.1.16

- Tråkk kjenner mappene «Tråkk styrke», «Tråkk løping» og «Tråkk sykkel» på intervals.icu. Finnes mappa for idretten, lagres nye maler og økter der, ellers i «Tråkk» som før

## Ferdig i 1.1.15

- Watten fra Stryd står stort under tempoet i alle løpeøkter, også når målet er puls. Øverst i ringen står det at tempoet kommer fra Stryd

## Ferdig i 1.1.14

- Tannhjul på forsiden åpner Innstillinger, med valg mellom Sykkel, Løp og Styrke øverst. Fanen inne i hver idrett er der som før
- Forsiden sier fra når det finnes en ny versjon, og «Oppdater» henter den. `npm run -s sum` skriver versjonen til `versjon.txt`, som appen sjekker mot. Kjør den ved hver utgivelse

## Ferdig i 1.1.13

- Rettet: skjermen kunne slukne før økta var startet, selv om pulsbeltet var koblet til og fullskjerm var på. Nå holdes den våken i et kvarter etter siste trykk mens du gjør deg klar
- Slipper systemet skjermlåsen under økta, tar Tråkk den igjen av seg selv

## Ferdig i 1.1.12

Alle de 89 strekfigurene er gått gjennom, bilde for bilde.

- Armene har fått riktig lengde. Hendene når midt på låret når figuren står, og markløft, roing, heng, planke og armhevinger har fått riktig høyde
- Pull-ups og nedtrekk vises forfra med bredt grep, så de skiller seg fra chin-ups
- Rettet: beinpress strekker beina nesten ut, magehjulet ender med rett kropp, goblet squat holder vekta under haka, sidegang med strikk løfter foten, og stanga går rett opp i markløft og rumensk markløft
- Bicepscurl og omvendt curl viser om stanga ligger over eller under hånda

## Ferdig i 1.1.11

Småtingene som sto igjen etter 1.1.10. Skal noe rulles tilbake, er 1.1.10 commit `02dfc3dcaadbba16551c9a7974ae336103d35a9b`.

- Kjappskriving: står det både prosent og watt på samme drag («10 min 80 % 250 W»), sier Tråkk fra i stedet for å velge
- Angrer du en plan som er delvis sendt, får du vite at mappa ligger igjen på intervals.icu. Tråkk sletter den ikke, for du kan ha lagt noe i den selv
- To planer med samme navn i kalenderen står hver for seg i «Se over», og kan angres hver for seg
- Byttes API-nøkkelen før en slettet mal eller merket «Tråkk» er sendt, sendes det med den nye nøkkelen
- Forkaster du en planlagt styrkeøkt, blir ikke en variant av en øvelse liggende blant dine egne
- Bestemt: endres samme mal eller økt på to enheter uten nett, gjelder det som ble gjort sist, som før

## Ferdig i 1.1.10

Hele appen er gått gjennom av flere en gang til. De viktigste rettingene:

- Opplastingen gir seg aldri når intervals.icu er nede eller du er uten nett, og går videre av seg selv når en nøkkel er rettet
- Er det ikke plass på enheten, blir økta likevel med i lista og lastet opp
- Står Tråkk åpen i flere faner, skriver de ikke over hverandres innstillinger, ruter og importerte økter
- En plan eller en økt som ble halvt sendt, og så endret, blir på intervals.icu nøyaktig den du ser
- En økt du starter før kalenderen er sendt, kobles til planen og står som gjort
- Kjappskriving: prosent av makspuls, og spenn som «150w-200w» og «50 % til 75 %»
- Styrke: tida på et sett går videre når du krysser av et annet, og flere måter å skrive en øvelse på blir forstått
- Sier rulla nei til en bratt stigning, får den den bratteste den tar imot
- Øvelsesnavnene i Statistikk vises helt på telefonen, og kalenderen står der du var når en økt er bygd

## Ferdig i 1.1.9

- Strekfigurer i bevegelse for alle de 89 øvelsene, med et kort råd om utførelsen. Egne øvelser låner figuren til den de ligner på
- Styrke er gått gjennom av flere: forslagene til neste gang, rekorder, retting av økter og maler på flere enheter er strammet opp
- De vanlige måtene å skrive en øvelse på blir forstått, også i økter fra intervals.icu
- Planlegging: skriv eller lim inn øvelser, varighet som følger øvelsene, like økter endres samlet, færre sett i lette uker, og varsel om tung beinstyrke på feil dag

## Ferdig i 1.1.8

- Styrkemalene du lager eller endrer, ligger i mappa «Tråkk» i biblioteket på intervals.icu, og er de samme på alle enhetene. Det gjelder også egne øvelser, med type og muskler
- Malene kan endres og slettes i biblioteket i Planlegg, og en styrkeøkt derfra lagres som mal med ett trykk
- Styrkeøkter i de andre mappene dine vises i Styrke når alle linjene er forstått

## Ferdig i 1.1.7

- Styrkeøktene hentes tilbake fra intervals.icu, så «Sist», forslag, rekorder og statistikk er de samme på alle enhetene
- «Rett økta»: navn, sett, oppvarming og RPE i en lagret styrkeøkt. Rettelsen sendes til intervals.icu og videre til de andre enhetene

## Ferdig i 1.1.6

- Antall runder på ruter som slutter der de starter, også underveis
- Tiden ruten tar, står ved profilen før du starter

## Ferdig i 1.1.5

- Tolv kjente ruter ligger klare under «Ruter», sortert etter tid, med tider etter FTP og vekt
- «Vis» på en rute flytter deg opp til kartet
- Den første prøven med Click (v1) på rulla: knappene virker etter at Click ble oppdatert i Zwift Companion

## Ferdig i 1.1.4

Etter den første prøven på rulla: rulla virket, men Click ga ingen trykk.

- Tråkk oppdager en Click som er koblet til uten å sende, og sier hvordan den oppdateres
- Arket til Click viser trykkene mens du prøver
- Bare den høyre av de to knappene på Click v2 vises i listen
- Trykk der ingenting kan endres, sier hvorfor

## Ferdig i 1.1.3

- Planer og bibliotek hentes på nytt når du åpner dem, og når du kommer tilbake til Tråkk
- Tråkk sier fra når en plan ikke er sendt, og derfor bare finnes på den enheten

## Ferdig i 1.1.2

- Sonefargene i økta er de samme som I1–I5 i Planlegg, også når du endrer grensene

## Ferdig i 1.1.1

Hele appen ble gått gjennom på nytt, og det som ikke var riktig eller lett å forstå, er rettet.

- Flere enheter: uker lagt inn fra telefonen kjennes igjen på Mac-en, og blir ikke doble selv om svaret fra intervals.icu blir borte
- Ferie i en plan som er lagt inn delvis: resten av ukene kommer rett etter, og du får vite det hvis planen da går forbi konkurransen
- To vinduer: utkastet og notatene følger med, det du gjør i ett blir ikke borte når et annet sender, og en økt lastes opp én gang
- En økt kan bare gå i én fane om gangen. Lukkes den, spør den andre om du vil fortsette
- Dagens økt ligger klar i Sykkel og Løp med ett trykk
- Det du har fylt ut, forkastes ikke uten at du blir spurt
- Kjappskriving: mer blir forstått, og det som ikke blir det, sies fra om
- Click som ikke svarer, og girskift med motstanden rulla fikk, står i loggen

## Ferdig i 1.1

- Pågående planer: fortsett på en plan som ligger i kalenderen, legg inn bare noen av ukene, og oppdater uten at noe dobles
- Notat mens du planlegger, ett per plan og ett for kalenderen
- CTL og ATL framover i en graf, og CTL ved slutten av hver uke
- Merket «Tråkk» på øktene som lastes opp
