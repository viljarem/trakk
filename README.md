# Tråkk

Treningsapp for sykkelrulle og tredemølle som kjører rett i nettleseren (Chrome eller Edge på Mac/PC).

- Styrer smartrulle via Bluetooth FTMS (testet for Elite Suito-T): ERG (fast watt) og stigning
- Pulsbelte og wattmåler via standard Bluetooth
- Zwift Click: + / − justerer watt (fri sykling) eller intensitet (økt)
- Planlagte økter fra intervals.icu, eller import av .zwo-filer
- Ruter tegnet i kart, med motstand etter terreng og virtuelle gir (Click eller Di2)
- Tymewear VitalPro: VE og pustefrekvens live, med Tyme-soner og tid i sone
- Løpemodus for mølle uten Bluetooth: Stryd gir fart, kadens og watt (ellers stiller du farten selv), med tempo, km-tider, løpeøkter fra intervals.icu og tale ved intervallbytte
- Ferdige økter lastes automatisk opp til intervals.icu (TCX), med nedlasting som reserve

## Bruk

Åpne siden i Chrome eller Edge. Safari og Firefox støtter ikke Web Bluetooth.
Legg inn FTP og intervals.icu API-nøkkel under Innstillinger. Nøkkelen lagres bare lokalt i nettleseren.

Tastatur: ↑/↓ juster, shift for større steg, mellomrom start/pause.

## Løping på mølle

Velg «Løp» øverst. Koble til Stryd, pulsbelte og eventuelt pustesensoren.
Legg inn terskeltempo, terskelwatt og terskelpuls under Innstillinger, eller hent dem fra intervals.icu.
Uten Stryd bruker Tråkk farten du stiller inn med + / −. I en økt med tempomål viser Tråkk hvilken fart du skal stille mølla på.
Økta lastes opp som løping fra Tråkk, så ikke lagre den samme økta på klokka også.

## Takk

Zwift Click-protokollen er basert på det åpne prosjektet SwiftControl/BikeControl av Jonas Bark.
Tymewear-protokollen er basert på det åpne prosjektet Tyme4All.
