# Containrar, 28 december 2026

För åkerier som ställer ut containrar och vill veta var de står. Ingen GPS på containern behövs.

## Så används det

- **Kontoret** öppnar Containrar i menyn, fyller i en nummerserie och skriver ut QR-etiketter. Listan visar plats, kund, projektnummer och hur länge varje container har stått där.
- **Föraren** skannar etiketten med mobilens kamera och väljer Hämta, Lämna hos kund eller Ställ på gården. Adressen skrivs in eller hämtas från mobilens position.
- **Uppdrag** av typen Container länkar till rätt container om numret finns i registret. Kund och adress är då ifyllda.
- **Historiken** visar vad som hänt, när och av vem. Varken kontoret eller föraren kan ändra den.

Menyvalet syns hos föraren först när företaget har lagt in en container.

## Regler

- Alla ändringar går genom `register_containers`, `edit_container` och `report_container_movement`. Tabellerna går bara att läsa.
- Alla förare i företaget ser alla containrar. Ett annat företag ser inget.
- Etiketten innehåller en länk, `/c/<id>`, och kräver inloggning. Den fortsätter att gälla när containern byter nummer.
- Samma sändning sparas en gång, även om mobilen skickar den igen.

## Gränser

- Utan täckning går ändringen inte att spara. Texten står kvar medan sidan är öppen.
- Listan har ingen karta över alla containrar. Varje container har en egen kartlänk.
- Hyra per dygn räknas inte ut och hamnar inte i fakturaunderlaget.
- Registret rymmer 1000 containrar per företag.

## Drift

Kör `drizzle/migrations/0010_containers.sql` med migrationsverktyget innan sidan publiceras. Edge Functions: inga.

Databasreglerna testas i `supabase/tests/containers.mjs` och flödena i `e2e/containers.spec.ts`.
