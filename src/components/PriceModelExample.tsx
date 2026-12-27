import { useState } from 'react';
import { MONTHLY_FEE_SEK, SETUP_FEE_SEK, formatSek } from '@/lib/transport-pricing';

const firstYear = 12 * MONTHLY_FEE_SEK + SETUP_FEE_SEK;

function amount(value: string, max: number) {
  const number = Number(value);
  return value.trim() !== '' && Number.isFinite(number) && number >= 0 && number <= max ? number : null;
}

/** Compares a per-user quote with our company price. The visitor supplies the other price. */
export function PriceModelExample() {
  const [users, setUsers] = useState('6');
  const [price, setPrice] = useState('200');
  const [setup, setSetup] = useState('0');
  const people = amount(users, 1000);
  const monthly = amount(price, 100000);
  const start = amount(setup, 10000000);
  const valid = people !== null && Number.isInteger(people) && people > 0 && monthly !== null && start !== null;
  const other = valid ? Math.round(people * monthly * 12 + start) : 0;
  const difference = Math.abs(other - firstYear);
  const field = 'mt-1 block min-h-11 w-full min-w-0 rounded-lg border bg-background px-3 text-base text-foreground';

  return (
    <fieldset className="mt-6 rounded-2xl border bg-muted/40 p-5 text-foreground">
      <legend className="px-2 font-semibold">Räkna på er offert</legend>
      <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
        <label>Antal användare<input className={field} type="number" inputMode="numeric" min="1" max="1000" value={users} onChange={event => setUsers(event.target.value)} /></label>
        <label>Kr per användare och månad<input className={field} type="number" inputMode="decimal" min="0" max="100000" value={price} onChange={event => setPrice(event.target.value)} /></label>
        <label>Startavgift i offerten<input className={field} type="number" inputMode="decimal" min="0" max="10000000" value={setup} onChange={event => setSetup(event.target.value)} /></label>
      </div>
      <output className="mt-4 block rounded-xl border bg-background p-4" aria-live="polite" aria-atomic="true">
        {valid ? (
          <>
            <span className="flex flex-wrap justify-between gap-x-3"><span>Offerten, första året</span> <strong className="tabular-nums">{formatSek(other)}</strong></span>
            <span className="mt-1 flex flex-wrap justify-between gap-x-3"><span>Aurora Transport, första året</span> <strong className="tabular-nums">{formatSek(firstYear)}</strong></span>
            <span className="mt-3 block border-t pt-3">
              {difference === 0 ? 'Kostnaden är densamma.' : `${other > firstYear ? 'Aurora' : 'Offerten'} kostar ${formatSek(difference)} mindre det första året.`}
            </span>
          </>
        ) : 'Fyll i minst en användare och priser som är noll eller högre.'}
      </output>
      <p className="mt-2 text-sm text-muted-foreground">Siffrorna i fälten är påhittade. Byt till dem i er offert, exkl. moms. Auroras belopp är tolv månader à {formatSek(MONTHLY_FEE_SEK)} plus {formatSek(SETUP_FEE_SEK)} i startavgift.</p>
    </fieldset>
  );
}
