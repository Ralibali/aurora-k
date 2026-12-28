# Egna inloggningar för kontoret, 28 december 2026

Ägaren öppnar Inställningar, Användare och bjuder in kollegor med e-post. Var och en väljer sitt eget lösenord. Alla på kontoret har samma behörighet.

## Regler

- Inbjudan gäller i 7 dagar, bara för den inbjudna adressen och bara en gång. En ny inbjudan ersätter den gamla.
- En förares adress kan inte bli en kontorsinloggning, eftersom föraren då skulle tappa förarvyn.
- Bara inbjudna kollegor kan tas bort. Den som registrerade företaget kan ingen ta bort, och ingen kan ta bort sig själv.
- Den som tas bort tappar åtkomsten direkt.
- `update-password` byter inte längre lösenord på en annan administratör.
- Databasens regler låter inte en administratör ta bort en annan administratörs roll eller profil.

## Drift

1. Kör `drizzle/migrations/0012_office_users.sql`.
2. Deploya `join-driver`, `send-email` och `update-password`.
3. Publicera webbplatsen.

Reglerna testas i `supabase/tests/office-users.mjs`.
