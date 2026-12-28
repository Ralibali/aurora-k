# Databasavbrott i december 2026

## Vad som hände

Inloggning, registrering och demobokning slutade fungera den 7, 8, 10, 23 och 28 december. Databasen gav `database_unreachable`. En omstart av servern hjälpte varje gång vi provade den.

De schemalagda jobben felade 22 av dagarna 1-28 december. Den 28 december kom första felet kl. 05.14 svensk tid. Lovable hade varnat kl. 05.12 att 34 procent av diskkapaciteten var kvar.

## Trolig orsak

- `aurora-notification-outbox` och `aurora-support-hub-sync` gick varje minut: 2 880 körningar per dygn.
- `cron.job_run_details` städades aldrig. Den hade 195 611 rader och tog 79 av databasens 109 MB.
- Servern är av typen Tiny. När den blev långsam startade nya jobb innan de gamla var klara.

Orsaken är inte bevisad. Den 24 och 25 december gick samma jobb utan fel. Loggarna från före avbrottet gick inte att läsa.

## Vad vi ändrade i produktion den 28 december

| Jobb | Före | Efter |
|---|---|---|
| `aurora-notification-outbox` | varje minut | `*/10 * * * *` |
| `aurora-support-hub-sync` | varje minut | `2-59/5 * * * *` |
| `aurora-cron-log-cleanup` | fanns inte | `37 2 * * *`, behåller sju dagar |

Vi tog också bort 176 402 loggrader äldre än sju dagar.

Appen skickar nya aviseringar direkt. Jobbet är en reserv, så ett omförsök kan dröja tio minuter.

## Kontrollera så här

```sql
select date_trunc('day', start_time)::date as dag, count(*) as korningar,
  count(*) filter (where status = 'failed') as fel
from cron.job_run_details group by 1 order by 1;
```

Räkna med ungefär 434 körningar per dygn och inga fel. Fortsätter felen är nästa steg en större server.

Gå tillbaka med `select cron.alter_job(job_id := 1, schedule := '* * * * *');` och samma rad för jobb 3.
