# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Bryllupsgjestene til Mathilde og Markus: blandet alder, fra venner til besteforeldre. De fleste åpner lenken på mobilen fra sms eller Messenger, ofte flere ganger i månedene før bryllupet og på selve dagen. Jobben deres: forstå at de er invitert, finne tid og sted, finne veien, se gaveønsker og vite hvordan de svarer.

## Product Purpose
Én side som erstatter spørsmålene gjestene ellers ville sendt brudeparet: når, hvor, hvordan komme seg dit, hva ønsker de seg, og hvem svarer jeg til. Suksess er at gjestene svarer innen fristen og møter opp på riktig sted til riktig tid uten å måtte spørre.

## Positioning
Personlig invitasjon fra Mathilde og Markus, ikke en mal fra en bryllupstjeneste: egne steder, eget program, egne kontaktpersoner.

## Operating Context
- Bryllup lørdag 19. juni 2027.
- Vielse kl. 13.00 i Flosta kirke, ca. én times kjøretur, velkomstdrink kl. 16.30 og middag kl. 17.00 i Høvåg bedehus, deretter dans utover kvelden.
- Svarfrist 1. april 2027. Gjestene svarer ved å ringe eller sende sms til Mathilde eller Markus (ingen skjema).
- Toastmastere: Synne Backe og Maren Ryder Lislevand, kontakt for taler og innslag.
- Gaveønsker: Kitch'n og Ønskelister.no, i tillegg til pengegaver via kontonummer.

## Capabilities and Constraints
- Statisk HTML/CSS/JS uten byggesteg, publisert på Vercel fra `main`.
- Norsk bokmål (`lang="nb"`).
- Nedtelling til vielsen (med sekunder); værmelding fra Yr som en liten linje ved hvert sted (dagens vær til varselet for 19. juni finnes); burgermeny i et fast toppfelt som alltid er synlig; scroll-animasjoner som kjøres én gang og som respekterer «redusert bevegelse»; innebygde Google-kart og veibeskrivelseslenker.
- Ennå ikke utfylt: adresser for begge steder, kontonummer, lenker til ønskelistene (plassholdere i `[ ]` og `href="#"`).

## Evidence on Hand
- Ekte navn, datoer, steder og telefonnumre står i `index.html`.
- Siden bruker `bilder/hero.jpg`; se `bilder/LES-MEG.md`. Ikke dikt opp bilder, adresser eller kontonummer.

## Product Principles
1. Det praktiske først: tid, sted og hvordan man svarer skal kunne finnes på sekunder på en mobil.
2. Varm og personlig, men aldri på bekostning av lesbarhet.
3. Fungerer for besteforeldre like godt som for venner.
4. Ingen innhold som ikke er sant: plassholdere står til brudeparet fyller dem inn.

## Accessibility & Inclusion
Gjester i alle aldre: lesbar tekststørrelse, kontrast etter WCAG AA, store trykkflater, og telefonnumre som kan ringes med ett trykk.
