# Från order till faktura – 30 november 2026

Releasen fyller luckan mellan order, körning och faktura: godsuppgifter och
referenser på uppdraget, väntetid från förarappen till fakturan, fraktsedel som
PDF och en rättning av hur förarens tillval faktureras.

## Byggt

### Gods, referens och kontakter
- Nya valfria fält på uppdraget: kundens referens (PO/order/bokning), godsbeskrivning,
  kolli, vikt, volym, pallplatser, flakmeter, farligt gods med uppgifter från
  avsändarens transporthandling samt kontakt vid hämtning och leverans.
- Nytt uppdrag har en hopfällbar sektion. Smart text och importerade ordrar (orderinkorg,
  dokument, smart import) föreslår mängder, referens och ADR-uppgifter ur ordertexten
  utan att skriva över det som redan fyllts i.
- Lastbehov för ruttoptimeringen (`route_demand`) kan nu anges. Lämnas det tomt används
  avrundade pallplatser, annars databasens standardvärde 1.
- Admin ser och ändrar uppgifterna i uppdragspanelen (ändringen loggas). Föraren ser dem i
  uppdraget med ring-knapp för kontakter, och en kort rad i uppdragslistan. Dispatchlistan
  visar mängd, referens och ADR-markering.
- Farligt gods kräver identifieringsuppgifter (databasregel). Uppgifterna är information,
  inte ett ADR-intyg; texten hänvisar alltid till avsändarens egna handlingar.

### Väntetid
- Föraren startar och avslutar väntetid per stopp (hämtning/leverans/annat) med orsak.
  Tiden tas från telefonen vid tryck och sparas med samma återförsöksnyckel tills servern
  bekräftar, även över omladdning (localStorage). Högst en pågående väntetid per uppdrag.
- Admin ser väntetiderna i uppdragspanelen, kan avsluta en pågående, registrera i efterhand
  och justera tider eller debitering. Justering kräver orsak och loggas med före/efter.
- Kundvillkor under Prislistor: timpris (tomt = faktureras inte, standard för alla
  befintliga kunder), fri väntetid per stopp (standard 15 min) och debitering per påbörjade
  minuter (standard 15).
- Fakturan får en rad per debiterbar väntetid. Pågående väntetid stoppar fakturering i
  klienten och i databasen (trigger på `invoices`). Fakturerade uppdrag låser väntetiden.
- Översikten visar ”Förare väntar på plats”. Statistik visar väntetid per kund och månad.

### Fraktsedel (PDF)
- Fraktsedel per uppdrag från uppdragspanelen och förarens uppdrag, och för flera valda
  uppdrag i dispatchen (en sida per uppdrag). Innehåller avsändare/mottagare, uppdragsgivare,
  förare och fordon, gods, ADR-ruta, planerad och faktisk tid, väntetid, instruktioner och
  mottagarens kvittens (signaturbild när den kan läsas, annars notering eller tomma rader).
- Dokumentet säger uttryckligen att det skapas från registrerade uppgifter.

### Fakturering
- Rättat: när föraren lade till ett tillval försvann uppdragets grundpris från fakturan.
  Tillval läggs nu ovanpå grundpriset. Bara ett uppdrag utan eget pris (manuell prissättning
  och inget belopp) låter tillvalen bära hela jobbet, som tidigare.
- Kundens referens skrivs på uppdragets första fakturarad och föreslås som ”Er referens” när
  alla valda uppdrag delar samma referens.
- Fakturaunderlaget räknar med samma logik som fakturan (grundpris, tillval, väntetid) och
  visar ”inkl. tillägg”. CSV-exporten har kundreferens, tillägg och väntetid.

## Deploy (ordning)

1. Tillämpa via Lovable Clouds migrationsverktyg:
   - `drizzle/migrations/0002_assignment_shipment_details.sql`
   - `drizzle/migrations/0003_assignment_waiting_times.sql`
   Spela inte om äldre migrationer. Typfilen regenereras av verktyget och redigeras inte manuellt.
2. Publicera frontend från main.

Edge Functions: inga. Nya hemligheter, buckets eller schemaläggare: inga.

Frontend tål att publiceras före migrationerna: väntetid, kundvillkor och redigering av
godsuppgifter döljs tills schemat finns, och nya uppdrag skickar bara godsfält som fyllts i.
Fyller någon i godsfält innan migration 0002 är tillämpad avvisas sparningen med ett fel.

## Verifiering

- `npm run validate`: typkontroll, lint, Vitest, PostgreSQL-tester och produktionsbygge.
- `supabase/tests/order-to-invoice.mjs` (ingår i `npm run test:db`): 14 PGlite-kontroller för
  fältregler, kundvillkor, idempotent start, en pågående per uppdrag, direkta skrivningar
  nekade, behörighet förare/annan förare/annat företag/anonym, fakturaspärr, låsning efter
  fakturering och loggad justering.
- `npm run test:dispatch`: nytt webbläsartest för godsuppgifter via smart text, ADR-spärr och
  sparad payload inklusive lastbehov.

## Begränsningar

- Återkommande serier (`recurring_assignment_series`) kopierar inte godsfälten; kopiera ett
  uppdrag eller skapa serien från formuläret för att få med dem.
- Kundportal och publik spårning visar inte de nya fälten (oförändrade Edge Functions).
- Väntetid registreras och visas, men ingen avisering skickas till kunden automatiskt.
- Fraktsedeln är inget ADR-transportdokument och ersätter inte avsändarens handlingar.
