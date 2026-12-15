# Återkommande uppdrag

## Orsak och rättning

Den ursprungliga migrationen från 4 juli skapade ett partiellt index med villkoret
`WHERE series_id IS NOT NULL`. PostgREST använder
`ON CONFLICT (series_id, series_date) DO NOTHING` utan indexvillkor. PostgreSQL
avvisar då hela anropet med `42P10`, även vid första försöket att skapa uppdrag.

Migration `drizzle/migrations/0008_recurring_assignment_conflict.sql` bygger ett
fullständigt unikt index innan det partiella tas bort. Två ordinarie uppdrag kan
fortfarande ha tomma seriefält. Redan skapade dagar i en serie hoppas över vid
omkörning, även efter manuell omplanering. En kontroll vid infogning säkerställer
att kund, förare och eventuellt fordon hör till samma företag som den aktiva serien.

## Drift

1. Kontrollera migrationens indexbygge i en testmiljö. Välj ett lugnt tillfälle
   eftersom indexet kan blockera skrivningar under arbetet.
2. Tillämpa den nya migrationen före `generate-recurring-assignments`.
3. Publicera webbappen och kontrollera Generera nu i ett isolerat testföretag
   utan mottagare för riktiga utskick. Välj ett datum inom 14 dagar. Upprepa
   försöket och kontrollera att antalet uppdrag är oförändrat.
4. Kontrollera att båda försöken syns i företagets historik och att en annan
   administratör utanför företaget inte kan se dem.

Manuella anrop kräver en verifierad företagsadministratör och begränsas till
administratörens företag. För schemalagd körning behövs en serverstyrd
schemaläggare med säkert förvarad autentisering. En sådan körning skickar
`POST` med `{"horizon_days":14}` till funktionen. Varje företag får en egen
historikpost. Den sammanlagda posten är endast för drift. Ingen schemaläggare
aktiveras av migrationen.

## Verifiering och återställning

Kör `node supabase/tests/recurring-assignments.mjs` för att återskapa felet och
testa migrationen. Kör `npm test -- AdminRecurringSeries generate-recurring-assignments`
för att testa administration, behörighet, återförsök och fellägen.

Vid återställning av funktionen kan det nya indexet ligga kvar även med den
föregående versionen. Att återgå till enbart det partiella indexet skulle
återinföra felet. Om en fullständig återställning krävs ska genereringen
pausas först. Skapa det tidigare partiella indexet före borttagning av
`assignments_series_occurrence_unique`, ta bort utlösaren
`check_generated_assignment_company` på `public.assignments` och därefter
funktionen `public.check_generated_assignment_company()` i en ny granskad migration.
