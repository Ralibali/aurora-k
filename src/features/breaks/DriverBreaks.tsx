import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { SwedishDateInput } from '@/components/ui/swedish-date-input';
import { formatStockholmTime, getStockholmDateKey } from '@/features/dispatch/dispatch-utils';
import { reportDate } from '@/features/reports/report-period';
import { breakMinutes, stockholmMoment } from './breaks';
import { useBreaks, useChangeBreak, type BreakChange } from './use-breaks';

const DAY = 24 * 60 * 60_000;

/** The driver registers when a break starts and ends, for the last seven days. */
export function DriverBreaks({ driverId }: { driverId: string }) {
  const today = getStockholmDateKey();
  const [from] = useState(() => new Date(Date.now() - 7 * DAY).toISOString());
  const [to] = useState(() => new Date(Date.now() + 2 * DAY).toISOString());
  const breaks = useBreaks(from, to);
  const change = useChangeBreak();
  const [date, setDate] = useState(today);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [added, setAdded] = useState(0);

  // Null means that the database has no table for breaks yet.
  if (breaks.data === null) return null;
  // An administrator who drives sees the whole company through the same query.
  const own = (breaks.data ?? []).filter(rest => rest.driver_id === driverId);
  const running = own.find(rest => !rest.ended_at);
  const finished = own.filter(rest => rest.ended_at).reverse();
  const save = (input: BreakChange, done?: () => void) => change.mutate(input, { onSuccess: done });

  function addAfterwards(event: FormEvent) {
    event.preventDefault();
    const startedAt = stockholmMoment(date, start);
    let endedAt = stockholmMoment(date, end);
    if (endedAt <= startedAt) endedAt = new Date(endedAt.getTime() + DAY);
    save({ type: 'save', id: crypto.randomUUID(), startedAt: startedAt.toISOString(), endedAt: endedAt.toISOString() }, () => { setStart(''); setEnd(''); setAdded(count => count + 1); });
  }

  return (
    <section aria-labelledby="driver-breaks" className="space-y-3 rounded-lg border bg-card p-4">
      <h2 id="driver-breaks" className="text-base font-semibold">Rast</h2>
      {breaks.isError ? (
        <div role="alert" className="text-sm"><p>Rasterna kunde inte hämtas.</p><Button variant="outline" className="mt-2 min-h-11" onClick={() => void breaks.refetch()}>Försök igen</Button></div>
      ) : (
        <>
          {running && <p className="text-sm" role="status">Rasten började {reportDate(running.started_at)} kl. {formatStockholmTime(running.started_at)}.</p>}
          <Button
            className="min-h-12 w-full"
            variant={running ? 'default' : 'outline'}
            disabled={change.isPending || breaks.isLoading}
            onClick={() => save(running
              ? { type: 'save', id: running.id, startedAt: running.started_at, endedAt: new Date().toISOString() }
              : { type: 'save', id: crypto.randomUUID(), startedAt: new Date().toISOString() })}
          >
            {running ? 'Avsluta rast' : 'Börja rast'}
          </Button>
          {running && <Button variant="ghost" className="min-h-11 w-full" disabled={change.isPending} onClick={() => save({ type: 'delete', id: running.id })}>Ta bort den pågående rasten</Button>}
          {change.isError && <p role="alert" className="text-sm text-destructive">{change.error.message}</p>}
          {finished.length > 0 && (
            <ul className="divide-y text-sm" aria-label="Raster de senaste sju dagarna">
              {finished.map(rest => {
                const label = `${reportDate(rest.started_at)} ${formatStockholmTime(rest.started_at)}–${formatStockholmTime(rest.ended_at!)}`;
                return (
                  <li key={rest.id} className="flex items-center justify-between gap-3 py-1">
                    <span>{label} <span className="whitespace-nowrap text-muted-foreground">{breakMinutes(rest)} min</span></span>
                    <Button variant="ghost" className="min-h-11" aria-label={`Ta bort rasten ${label}`} disabled={change.isPending} onClick={() => save({ type: 'delete', id: rest.id })}>Ta bort</Button>
                  </li>
                );
              })}
            </ul>
          )}
          <details>
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">Lägg till en rast i efterhand</summary>
            {/* A new key clears the "required" message the emptied fields would otherwise show. */}
            <form key={added} className="grid grid-cols-2 gap-3" onSubmit={addAfterwards}>
              <div className="col-span-2"><Label htmlFor="break-date">Dag</Label><SwedishDateInput id="break-date" type="date" required value={date} onValueChange={setDate} /></div>
              <div><Label htmlFor="break-start">Började</Label><SwedishDateInput id="break-start" type="time" required value={start} onValueChange={setStart} /></div>
              <div><Label htmlFor="break-end">Slutade</Label><SwedishDateInput id="break-end" type="time" required value={end} onValueChange={setEnd} /></div>
              <Button type="submit" className="col-span-2 min-h-12" disabled={change.isPending || !date || !start || !end}>Spara rasten</Button>
            </form>
          </details>
        </>
      )}
    </section>
  );
}
