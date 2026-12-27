# Aurora Transport – sammanhängande Juice-upplevelse

> Utseendet i det här dokumentet är ersatt. Se [Aurora Transports utseende](design-norrsken.md).

## Syfte

Ge besökare, transportledare, förare och kunder en sammanhängande upplevelse. Den publika sajten ska förklara produkten och göra nästa steg tydligt. Arbetsytorna ska prioritera nästa uppgift, fungera med fingret och skilja verkligt tomma listor från data som inte kunde hämtas.

## Designunderlag

Två färdigställda Juice-designer ligger till grund för implementationen:

- Startsida: `gen_or3T0FkGb42Nba7mjwnV2Euu`.
- Transportledarens arbetsyta: `gen_uEVuok2SbHaoFl79TnjvawrT`, med startsidan som visuell referens.

Grunden är Inter, svart `#080908`, vita paneler, ljusgrå arbetsytor, tunna kantlinjer och blå huvudåtgärder. Små kontroller och textstorlekar från prototyperna har ökats för faktisk användning. Dekorativt blått är `#007aff`; fyllda knappar och små blå länkar använder mörkare blått för bättre kontrast.

Juices dekorativa vägfoto serveras lokalt från `public/juice/`. Produktillustrationerna är HTML med uttrycklig märkning som exempeldata. Påståenden om kunder, besparingar, betalning, inkasso och appbutiker som inte styrks av produkten har inte förts över från prototypen.

## Vad som ändrats

| Del | Nytt beteende och presentation |
| --- | --- |
| Publik sajt | Gemensamt sidhuvud, sidfot och varumärke, även på annonssidorna. En mobilmeny. Produktkapitel, begripligt pris, FAQ och tydliga vägar till provperiod respektive personlig demo. Svensk och engelsk navigation samt dialoger följer sidans språk. |
| Kunskapsbank och juridik | Sökning, ämnesfilter, resultatantal, tomt läge och relaterade guider. Blogg, kontakt, om oss och hela avtalstexterna renderas också som läsbar HTML vid bygget. |
| Formulär | Kopplade etiketter, autofyllnad, fel vid rätt fält, fokus på första felet och kvarvarande inmatning vid nätverksfel. Bekräftelse ges efter lyckat sparande. |
| Inloggning och registrering | Samma designspråk, visa/dölj lösenord, tydlig återhämtning och tre onboardingsteg. Även förarinbjudan har kopplade fält, tydliga fel och återförsök. E-post från startsidan följer med via router state utan automatisk registrering eller e-post i URL:en. |
| Transportledning | Mörk sidomeny, sökning över hela navigationen, fyra nyckeltal och prioriterad åtgärdskö. Synliga filter även vid direktlänkar. Ljust läge, mörkt läge och systemläge fungerar i både arbetsyta och dialoger. |
| Förare | Pågående eller nästa körning först, tydlig fortsätt-åtgärd, kontakt med kontoret, större tryckytor och mobilanpassade filter. Samma formspråk på uppdragsdetaljer, tidrapport, fakturor och profil. |
| Kundportal och spårning | Sökbara uppdrag, mobilkort, tydliga fakturor, återkoppling vid kopiering och leveransbevis vid rätt uppdrag. Beräknad ankomst skiljs från registrerad ankomst. |
| Plattformsadmin | Samma skal och en textmärkt mobilmeny med aktuellt menyval. |

Formulärens befintliga payloads, rollkontroller, villkorsgodkännande och förarens offline-/upphämtningsflöde är bevarade. Publika konverteringsöverlägg har ersatts av sidans egna åtgärder och en kompakt cookiepanel.

### Rättningar av konkret beteende

- Planerade uppdrag räknas likadant i nyckeltalet och listan det öppnar.
- Misslyckad hämtning visar en varning och återförsök, inte påhittad ledig kapacitet eller noll timmar.
- Förarveckor räknas enligt kalendern i Stockholm, inklusive söndag, årsskifte och sommartid.
- Föraråtgärden som ändrar tillgänglighet heter nu vad den faktiskt gör.
- Förarens status ändras först efter serverbekräftelse och uppdaterar rätt profilcache. Nätverksfel låser inte längre lösenords- eller utloggningsknappar.
- Kundpriser behåller inmatningen efter sparfel. Misslyckad återkallelse av en portallänk rapporteras som fel och länken ligger kvar.
- Transportförfrågningar visar serverns felbesked och behåller samma bokningsreferens när kunden försöker igen. PDF-export kan återförsökas med samma underlag.
- Den engelska demodialogen går att stänga och öppna igen från samma länk.
- Spårningen kan behålla senaste status vid tillfälliga avbrott. Vid en avstängd, ogiltig eller utgången länk (HTTP 400/401/403/404/410) försvinner tidigare transport-, positions- och föraruppgifter.

## Prestanda och tillgänglighet

De fyra befintliga Inter-filerna har komprimerats från totalt 1 302 640 till 444 372 byte i WOFF2. Ursprungliga filer och licenser är kvar. Inga nya externa typsnittsanrop eller npm-beroenden har införts.

Huvudkontroller har minst 44 px tryckyta, primära formuläråtgärder normalt 48 px, mobila inmatningsfält 16 px och dialoger en nåbar stängknapp. Tangentbordsfokus, Escape, fokusåtergång och aktiv navigation har kontrollerats. Sidornas huvudbudskap är synligt utan scrollanimationer.

## Verifiering

- TypeScript och ESLint: godkända.
- Vitest: **500 tester i 84 filer godkända**.
- PostgreSQL: samtliga fem script i `test:db` godkända, inklusive fordonskontrollernas behörigheter, oföränderliga historik och återförsök.
- Playwright: **38 av 38 scenarier godkända i en körning**. De omfattar bland annat uppdragsskapande, dispatch, konfliktbekräftelse, återförsök, fakturor, export, mobilnavigation, publika formulär och språkval.
- Tematestet verifierar verkliga panel-, dialog- och inputfärger, minst 7:1 textkontrast för dessa ytor, sparat tema efter omladdning samt byte mellan systemets ljusa och mörka läge.

Produktionsbygget med statisk HTML, SEO, PWA och innehållskontroller ingår även i GitHubs CI före merge. Den lokala samlade körningen passerade typkontroll, lint, samtliga 500 tester och databastester men avbröts av körmiljöns minnesgräns i byggsteget. Inga kontroller har tagits bort eller hoppats över i CI.

Browserkontrollerna använder fiktiva Supabase-adresser och syntetiska användare/uppdrag. Externa HTTP-anrop, WebSockets och service workers blockeras eller mockas. Inga riktiga kundmejl, inloggningar eller dataskrivningar ingår.

Breddkontrollen omfattar 390 och 1440 px. Utfallet finns i [publika vyer](ux/juice/public-checks.json) och [auth, förare och portal](ux/juice/journey-checks.json). Dessa är visuell och funktionell QA, inte en fullständig tillgänglighetscertifiering.

Slutpasset omfattar även alla fyra annonssidorna och den engelska demodialogen i båda bredderna samt sex nya mobila förar-/portalvyer. Samtliga nådde godkänd bredd- och runtimekontroll. En lokal Chromiumkrasch på den engelska mobildialogen krävde ett riktat omtag; det omtaget var godkänt. Se [kampanjkontroller](ux/juice/campaign-checks.json), [riktat omtag](ux/juice/campaign-retry-checks.json) och [mobila undersidor](ux/juice/mobile-subpage-checks.json).

## Förhandsbilder

Samtliga uppdrags- och kunduppgifter i bilderna är exempeldata.

### Startsida

![Startsida på dator](ux/juice/landing-desktop.png)

[Mobil startsida](ux/juice/landing-mobile.png)

### Transportledarens översikt

![Översikt på dator](ux/juice/workspace-desktop.png)

[Mobil översikt](ux/juice/workspace-mobile.png)

[Mörkt läge och sökdialog](ux/juice/workspace-theme-dark.png)

### Övriga flöden

- [Inloggning](ux/juice/login-desktop.png)
- [Demoförfrågan](ux/juice/demo-desktop.png)
- [Förarvy i mobilen](ux/juice/driver-mobile.png)
- [Kundportal i mobilen](ux/juice/portal-mobile.png)
- [Kampanjsida](ux/juice/campaign-desktop.png)
- [Engelsk demodialog i mobilen](ux/juice/english-demo-mobile.png)
- [Förarprofil i mobilen](ux/juice/driver-profile-mobile.png)
- [Kundens bokningsförfrågan i mobilen](ux/juice/portal-booking-mobile.png)

## Release

Detta är frontendändringar. Inga nya migrationer eller Edge Functions behöver deployas. Beroenden, `package-lock.json`, genererade Supabase-filer och historiska migrationer är oförändrade. Fordonskontrollernas befintliga PostgreSQL-test körs nu direkt i `test:db` tillsammans med övriga databastester, i stället för i en barnprocess från Vitest. Alla databasassertioner är oförändrade och ingår fortsatt i `npm run validate` och CI.

PublicBookingPage har ändrad presentation och validering men bevarad uppladdnings- och API-logik. Vid samordning med säkerhets-PR #74 ska dess säkrare filhantering behållas.

GitHub-merge och publicering i Lovable är separata steg. Denna rapport och lokala browserkontroller bevisar inte att en ny frontendversion är publicerad på auroratransport.se.
