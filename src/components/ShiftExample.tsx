import { SwedishDateInput } from '@/components/ui/swedish-date-input';
import { useState } from 'react';

function minutes(time: string) {
  if (!/^\d{2}:\d{2}$/.test(time)) return NaN;
  const [hours, mins] = time.split(':').map(Number);
  return hours * 60 + mins;
}

function duration(value: number) {
  return Math.floor(value / 60) + ' h ' + (value % 60) + ' min';
}

export function ShiftExample() {
  const [start, setStart] = useState('22:00');
  const [end, setEnd] = useState('02:00');
  const [breakTime, setBreakTime] = useState('30');
  const difference = minutes(end) - minutes(start);
  const gross = difference < 0 ? difference + 24 * 60 : difference;
  const rest = Number(breakTime);
  const valid = Number.isFinite(gross) && gross > 0 && breakTime !== '' && Number.isInteger(rest) && rest >= 0 && rest <= gross;
  const net = gross - rest;
  const inputClass = 'mt-1 block min-h-11 w-full min-w-0 rounded-lg border bg-background px-3 text-base text-foreground';
  return (
    <fieldset className="mt-6 rounded-2xl border bg-muted/40 p-5">
      <legend className="px-2 font-semibold">Räkna på ett arbetspass</legend>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <label>Start<SwedishDateInput className={inputClass} type="time" value={start} onValueChange={setStart} /></label>
        <label>Slut<SwedishDateInput className={inputClass} type="time" value={end} onValueChange={setEnd} /></label>
        <label>Rast (min)<input className={inputClass} type="number" inputMode="numeric" min="0" max="1439" value={breakTime} onChange={e => setBreakTime(e.target.value)} /></label>
      </div>
      <output className="mt-4 block rounded-xl border bg-background p-4" aria-live="polite" aria-atomic="true">
        {valid ? (
          <>
            <span className="block font-semibold">Exempel på en tidrapport</span>
            <span className="block tabular-nums">{start}–{end}{difference < 0 && ' nästa dag'}</span>
            <span className="block text-sm">{rest} min rast</span>
            <span className="mt-2 block text-sm">
              {duration(gross)} mellan start och slut · <span className="whitespace-nowrap">{duration(net)} efter rast</span>
            </span>
            <span className="mt-2 flex flex-wrap justify-between gap-x-2 border-t pt-2 font-semibold">
              <span>Decimaltimmar</span>{" "}<span>{(net / 60).toFixed(2).replace('.', ',')} h</span>
            </span>
          </>
        ) : 'Ange två olika klockslag och en rast som ryms inom passet.'}
      </output>
      <p className="mt-2 text-sm text-muted-foreground">Decimaltimmarna är avrundade till två decimaler. En tidigare sluttid räknas som nästa dag. Exemplet förutsätter ett dygn utan tidsomställning.</p>
    </fieldset>
  );
}
