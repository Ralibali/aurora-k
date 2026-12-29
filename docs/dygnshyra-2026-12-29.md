# Dygnshyra för containrar, 29 december 2026

## Så räknas hyran

- Ett dygn är en natt. Ut på måndag och hem på fredag är fyra dygn. Ut och hem samma dag är ett.
- Hyran startar när föraren väljer Lämna hos kund och slutar när containern hämtas, ställs på gården eller tas ur drift.
- Flyttas containern till en ny adress hos samma kund fortsätter hyran. En ny kund får en ny hyra.
- Priset hämtas i den här ordningen: eget pris på hyran, kundens pris, prislistan för typ och volym.
- Fria dygn räknas från första dagen och ges en gång per utställning.

## Så används det

1. Kontoret öppnar Containrar, Hyra och priser, och fyller i prislistan.
2. Kundens eget pris och fria dygn ställs in på kundens sida.
3. Sidan visar varje kund med dygn och belopp. Kontoret väljer kund om föraren skrev fel namn.
4. Gå till fakturan skapar raderna. Kontoret kan ändra dem innan fakturan sparas.

En container som står kvar kan faktureras löpande. Välj den 1:a i "Räkna dygn fram till" för att ta med hela månaden före.

## Regler i databasen

- `container_rental_charges` håller reda på vilka nätter som är fakturerade. Samma natt kan inte faktureras två gånger, och inte i förväg.
- Tas en faktura bort blir dess nätter ofakturerade igen.
- Sparade fakturarader med hyra kan inte ändras i efterhand.
- Efter första fakturan ligger start, kund och fria dygn fast.
- Förare ser varken hyror eller priser. Andra företag ser inget.

Momsen är 25 procent på alla hyresrader. Kontoret kan ändra den på fakturan.

## Drift

Kör `drizzle/migrations/0014_container_rent.sql` innan sidan publiceras. Edge Functions: inga.

Reglerna testas i `supabase/tests/container-rent.mjs`, `rent.test.ts` och `e2e/container-rent.spec.ts`.
