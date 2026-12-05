# SEO-läge Aurora Transport

Uppdaterad 2026-12-02 av Claude. Märkning: **V** = kontrollerad 2026-12-02, **T** = tidigare uppgift som inte är kontrollerad i dag, **?** = okänd.

## Projektregister

| Uppgift | Värde | Status |
|---|---|---|
| Publik domän | https://auroratransport.se. Startsidan: titel "Transportledningssystem för små åkerier", canonical till startsidan, `index, follow`, text i HTML. | V |
| Repo | Ralibali/aurora-k | V |
| Produktion | Main och publicerad Lovable-version är separata steg. Backend deployas från Lovable. Repot har inga GitHub-deployments. | V (AGENTS.md) |
| Analys | Ingen åtkomst till Search Console eller GA4 i denna omgång. | V |
| Viktigaste konvertering | Konto (`/register`) eller demo (`/boka-demo`) → fungerande uppsättning → betalande kund | T |
| Pris enligt startsidans metabeskrivning | 449 kr/mån och 3 500 kr i startavgift, exklusive moms | V |

## Pågående arbete

PR #67 *SEO vecka 1: crawlbara sidor, korrekt tidrapportcopy och "Hur hittade du oss?"* öppnades 2026-12-02 och väntar på godkännande. Den ger elva publika sidor och tio bloggposter sitt fulla innehåll i HTML, rättar copy om stämpling, rättar stavningen av författarnamnet och lägger till frågan "Hur hittade du oss?" med en ny migration (`drizzle/migrations/0005_lead_heard_about.sql`). Efter merge ska migrationen deployas och frontend publiceras från Lovable, enligt PR-texten.

Den här filen ändrar inget i den PR:en. PR #67 nämner en 90-dagarsplan som inte finns i repot; lägg den här när den finns, så att nästa vecka kan bygga vidare på den.

**Granskning 2026-12-05** (kommentar i PR #67): Databasändringen är additiv och säker, och publiceringslistan stämmer (Edge Functions: inga, migration: `0005_lead_heard_about.sql`). PR:en krockar sedan 2026-12-05 med main i `scripts/generate-static-pages.mjs`. Orsaken är att #70 förrenderade samma nio produktsidor. Kvar att rätta före merge:
- kontroller i `check-search-pages.mjs` för `/om-oss`, `/kontakt` och de tio bloggposterna
- texten om stämpling på tre sidor, bland dem `/akeri-system`
- att löneexporten är en PAXml-fil som laddas ner, inte en automatisk överföring

PR #51 (2026-10-08, *Rätta adminfel och ersätt dold förrendering med riktiga sidor*) gör delvis samma sak som #67. Stäng den eller bryt ut adminrättelserna när #67 är mergad.

## Prioriterade åtgärder

1. **Lös konflikten i PR #67 och rätta punkterna i granskningen**, merga, deploya migrationen, publicera i Lovable och kontrollera att `/om-oss`, `/kontakt` och bloggposterna visar hela texten utan JavaScript. De nio produktsidorna kom med i #70.
2. **Ge åtkomst till Search Console** för auroratransport.se, så att effekten av #67 går att mäta. Baslinjen behöver hämtas före publiceringen.
3. Kontrollera registrering, betalning och aktivering i ett testflöde innan sidorna marknadsförs mer. Beskriv bara funktioner, integrationer, exportformat och priser som finns.

## Portföljregister 2026-12-02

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
