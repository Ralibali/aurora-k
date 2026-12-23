# Aurora Transport: fakta för publika sidor och söksvar

Kontrollerat mot koden 2026-12-10. Basversion: `7fd6952f596e8944f5d07884e2b77459f7d64636`.
Detta underlag bekräftar vad den granskade koden säger. Det är inte ett kvitto på publicering, betalningar eller en viss kunds integrationer.

## Verifierat i koden

| Uppgift | Underlag |
| --- | --- |
| Kanonisk webbplats: `https://auroratransport.se`. Varumärket hör till Aurora Media AB, inte ett separat bolag med liknande namn. | [Projektets dokumentation](../../README.md), [projektinstruktioner](../../AGENTS.md) |
| Månadspris: 449 kr för bolaget. Engångsavgift för uppstart: 3 500 kr. Båda exklusive moms. | [Prisvariabler](../../src/lib/transport-pricing.ts), [prissidan](../../src/pages/VadKostarTransportledningssystemPage.tsx) |
| Tolv betalda månader kostar 5 388 kr; med uppstart blir exemplet 8 888 kr exkl. moms. Detta är ett räkneexempel, inte en årsbindning. | [Prissidans beräkning](../../src/pages/VadKostarTransportledningssystemPage.tsx) |
| Prissidan anger obegränsat antal förare och ingen bindningstid. Uppsägning gäller till periodens slut. | [Prissidan](../../src/pages/VadKostarTransportledningssystemPage.tsx), [villkor](../../src/pages/TermsPage.tsx) |
| Provperioden i koden är 14 dagar. Prissidan anger att inget kort krävs under den. | [Provperiod](../../src/lib/trial.ts), [prissidan](../../src/pages/VadKostarTransportledningssystemPage.tsx) |
| Publika sidor skiljer trafikledning, körorder, tidrapportering och fakturaunderlag. | [Statisk sidgenerering](../../scripts/generate-static-pages.mjs) |

## Frågor och befintliga vägar vidare

| Besökarens fråga | Sida och nästa steg |
| --- | --- |
| Vad kostar en digital körorderapp? | `/kororder-app` → `/vad-kostar-transportledningssystem`. Visa både månadspris och uppstart. |
| Hur ser trafikledarens och förarens arbete ut? | `/boka-demo` eller produktens befintliga demoväg. |
| Hur blir ett uppdrag ett fakturaunderlag? | Prissidans länkar till `/kororder-app` och `/tidrapportering-transport`. Det är inte ett löfte om en viss extern bokföringsintegration. |

## Rättning 2026-12-10

Körordersidans svar på prisfrågan saknade uppstartsavgift och momsangivelse. Heroavsnitt och FAQ använder nu samma prisvariabler som prissidan och länkar till hela kostnadsbilden. Inga faktiska priser eller betalflöden ändras.

Läget för PR 80, 81 och 82 står i [LAGE.md](LAGE.md).

## Arbetstid 2026-12-22

Reglerna på `/tidrapportering-transport` kommer från [Transportstyrelsens sida om vägarbetstid](https://www.transportstyrelsen.se/sv/vagtrafik/yrkestrafik/vagarbetstid/regler-om-vagarbetstid/). Appen sparar start och stopp per uppdrag. Den har inget fält för rast eller för arbete mellan uppdragen. Skriv inte att den ensam uppfyller kravet på register.

## Nästa datapunkt

Följ om besök på körordersidan leder vidare till prisinformation och en kvalificerad demoförfrågan. Använd det befintliga `cta_click`-flödet, befintlig leadmätning och [analysreglerna](../analytics-ga4.md). Kontrollera frivilligt angiven trafikkälla separat från automatisk attribution. Inga privata leaduppgifter eller trafikrapporter ska läggas i repot.
