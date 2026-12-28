# SEO-läge Aurora Transport

## Läge 2026-12-28

- `/akeri-system` svarar nu på "åkerisystem" med ett orderexempel, en lista över vad som ingår och inte, en prisräknare och sju frågor. Google visade andra sidor för sökningen. Startsidan, Om oss, budsidan, Fortnox-sidan och köpguiden länkar därför dit i brödtexten.
- `/transportledningssystem` förklarar flödet från bokning till faktura och jämför fyra prismodeller. Google kände till sidan men hade inte läst den den 28 december. Kontrollera leverantörernas priser igen senast i juni 2027.
- `/fraktsedel-mall` och `/foljesedel-mall` är gratis mallar. ChatSEO mätte cirka 90 sökningar i månaden för vardera. Kraven på fraktsedeln kommer från 7–13 §§ lagen (1974:610) om inrikes vägtransport. `/digital-foljesedel` svarar fortfarande på digital följesedel, `/kororder-app` på körorder.
- De publika sidorna tömdes och visade en laddningsruta när JavaScript startade. `src/main.tsx` hämtar nu sidans kod först. Lägg nya publika sidor i `src/public-pages.tsx`. Animera inte in rubriker från osynligt läge.
- `/fortnox` visar vad som förs över och vad ni gör på annat sätt.
- Bygg ingen sida för "transportsystem" eller "arbetsordersystem". ChatSEO:s genomgång av topp 10 visade infrastruktur respektive bygg och service.
- Låt `/tidrapportering-transport` vara. Den byggdes om 2026-12-23. Bedöm den tidigast i mars 2027, men rätta sakfel direkt.
- ChatSEO läser rätt egenskap, `https://auroratransport.se/`, sedan 2026-12-28.

## Läge 2026-12-23

Avsnittet ersätter äldre uppgifter längre ned där de skiljer sig åt. Repot är publikt: spara siffror från Search Console någon annanstans.

### En sida per sökning

| Sökning | Sida som ska svara |
|---|---|
| tidrapportering eller tidrapport + transport, åkeri, chaufför, lastbil, app | `/tidrapportering-transport` |
| körorder | `/kororder-app` |
| transportplanering, planeringssystem för åkeri | `/transportplanering` |
| följesedel, transportsedel | `/digital-foljesedel` |
| åkerisystem | `/akeri-system` |
| vad är ett transportledningssystem, TMS | `/transportledningssystem` |
| vad kostar ett transportledningssystem | `/vad-kostar-transportledningssystem` |
| transportledningssystem för små åkerier | `/` |
| fakturaunderlag transport | `/blogg/stam-av-transportunderlag-fore-fakturering` |

Skapa inte en ny sida för en sökning som redan har en. Bygg ut sidan i tabellen. Körordersidan ska inte ha ordet tidrapport i titeln, eftersom Google då väljer mellan två sidor.

### Det här ändrades

- Tidrapportsidan visar vad en tidrapport ska innehålla enligt Transportstyrelsen, ett exempel på en dag och tre slags appar. Kontrollera reglerna igen senast i juni 2027.
- Svaren på vanliga frågor låg gömda på fyra sidor. `MarketingFaq` skriver dem i sidans HTML.
- Åkerisystem, digital följesedel och transportbemanning saknade länkar från andra sidor. De ligger nu i sidfoten.
- Nio guider länkar till den produktsida som hör till ämnet i stället för till `/tjanster`.
- Två artiklar svarade på samma fråga som en produktsida. Deras adresser leder nu till `/vad-kostar-transportledningssystem` och `/transportledningssystem`.

### Kontroll

`npm run build` kör `scripts/check-search-pages.mjs`. Den stoppar bygget om en sida i sitemap saknar länkar, om ett svar är gömt eller om körorder och tidrapport blandas ihop.

### Öppna PR:er som berörs

| PR | Läge |
|---|---|
| #80 | Länken från körordersidan finns sedan #93. Länken från guiden om nattpass ingår nu. |
| #81 | Ersatt av uppdelningen 2026-12-23. |
| #82 | Rör samma tidrapportsida. Exemplet i demon är kvar att granska. |

## Ögonblicksbild 2026-12-02

Uppföljd 2026-12-05. Märkning: **V** = kontrollerad 2026-12-02, **T** = tidigare uppgift som inte är kontrollerad i dag, **?** = okänd.

## Projektregister

| Uppgift | Värde | Status |
|---|---|---|
| Publik domän | https://auroratransport.se. Startsidan: titel "Transportledningssystem för små åkerier", canonical till startsidan, `index, follow`, text i HTML. | V |
| Repo | Ralibali/aurora-k | V |
| Produktion | Main och publicerad Lovable-version är separata steg. Backend deployas från Lovable. Repot har inga GitHub-deployments. | V (AGENTS.md) |
| Analys | Ingen åtkomst till Search Console eller GA4 i denna omgång. | V |
| Viktigaste konvertering | Konto (`/register`) eller demo (`/boka-demo`) → fungerande uppsättning → betalande kund | T |
| Pris enligt startsidans metabeskrivning | 449 kr/mån och 3 500 kr i startavgift, exklusive moms | V |

## Uppföljning 2026-12-05

[#67](https://github.com/Ralibali/aurora-k/pull/67) är en separat ändring för crawlbar HTML, korrekt tidrapporttext och den valfria frågan ”Hur hittade du oss?”. Vid kontroll 2026-12-05 var konflikten löst på `7267477d`. Lokalt passerade 478 tester och ett webbläsartest med simulerad backend. Migration, publicerad frontend och det verkliga demoflödet är ännu inte verifierade i produktion. Nio produktsidor förrenderades redan av #70. Bevara den funktionaliteten och verifiera vad #67 tillför, särskilt `/om-oss`, `/kontakt` och berörda blogginlägg.

Granskningen den 5 december pekade på överlapp i `scripts/generate-static-pages.mjs`, saknade kontroller i `check-search-pages.mjs`, föråldrad text om stämpling på tre sidor och text som gav intryck av automatisk löneintegration. Beskriv exporten som en nedladdningsbar PAXml-fil om det är vad dagens flöde gör.

Databasändringen `drizzle/migrations/0005_lead_heard_about.sql` och frontend behöver verifieras i rätt ordning vid en senare publicering. Kontrollera att en testförfrågan sparar källan i leadraden, och att exporten och meddelandet visar samma värde.

Den äldre #51 överlappar delvis. Bedöm adminrättelserna separat när #67 har verifierats. En 90-dagarsplan nämns i #67 men saknades i repot vid kontrollen den 2 december.

## Prioriterade åtgärder

1. **Slutför och verifiera #67 mot senaste `main`.** Vid godkänd publicering: kör migrationen före frontend och kontrollera både HTML utan JavaScript och demoflödet.
2. **Åtkomst till Search Console** finns sedan 2026-12-22.
3. Kontrollera registrering, betalning och aktivering i ett testflöde innan sidorna marknadsförs mer. Beskriv bara funktioner, integrationer, exportformat och priser som finns.

## Portföljregister 2026-12-02 (historisk ögonblicksbild)

Tabellen återger läget den 2 december. Se den daterade uppföljningen ovan för senare förändringar.

| Projekt | Domän | Repo | Publicering | Data | Läge |
|---|---|---|---|---|---|
| Hönsgården | honsgarden.se (V) | honsgarden-85030ffc (V) | main → Vercel (V) | GSC via ChatSEO (V) | Arbetsomgång 1 (vinterartikeln) klar för granskning |
| Odlingsdagboken | odlingsdagboken.com (V) | garden-magic-bloom (V) | Lovable-hosting (T) | Ingen GSC-åtkomst | Såkalender 2027 live med innehåll i HTML (V). PR #44 öppen sedan 2026-11-11. |
| Updro | updro.se (V) | updro (V) | main → Vercel (V) | Ingen GSC-åtkomst | Stor SEO-omläggning 2026-11-30 |
| Aurora Transport | auroratransport.se (V) | aurora-k (V) | main och Lovable-publicering är separata steg (V) | Ingen GSC-åtkomst | Se ovan |
| Aurora Media | auroramedia.se (repo) | aurora-media-lead-generation (V) | vercel.json finns (T) | ? | Inte kontrollerad live |
| Bergs Slussar Glamping | goglampingsweden.se (repo) | g-ta-kanal-glamping (V) | ? | ? | Bokningsflödet ändras just nu; inga SEO-ändringar |
| StayBoost | stayboost.se (repo) | stayboost-guest-flow (V) | Dockerfile, DEPLOY.md (T) | ? | Aktiv utveckling; inga SEO-ändringar |
| Cykelhjälpen | cykelhjalpen.se (repo) | cykelhjalpen (V) | vercel.json (T) | ? | Affärsmodellen ska kontrolleras först |

"repo" betyder att domänen kommer från canonical i repot men inte är kontrollerad live i dag.

## Containeruthyrning, 28 december 2026

`/program-containeruthyrning` säljer containerregistret. Sidan är byggd för "program för containeruthyrning". Volymen är okänd hos ChatSEO, men det är den enda av tio prövade sökningar där ett program ligger överst. "Spåra container" har 70 sökningar i månaden men gäller sjöfrakt. "Containersystem" och "containerhantering" har 10 var och gäller utrustning och hamnar.

Låt sidan vara till slutet av mars. Rätta sakfel direkt, till exempel när kontoret får flera inloggningar.
