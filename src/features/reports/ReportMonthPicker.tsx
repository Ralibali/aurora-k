import { sentenceCaseDateLabel, getStockholmDateKey } from '@/features/dispatch/dispatch-utils';

const monthName = new Intl.DateTimeFormat('sv-SE', { month: 'long', timeZone: 'UTC' });
const months = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1).padStart(2, '0'),
  label: sentenceCaseDateLabel(monthName.format(new Date(Date.UTC(2026, index, 1)))),
}));

/** Native month inputs can show English month names or accept a six-digit year. */
export function ReportMonthPicker({ value, onChange }: { value: string; onChange: (month: string) => void }) {
  const [year, month] = value.split('-');
  const currentYear = Number(getStockholmDateKey().slice(0, 4));
  const years = Array.from({ length: 21 }, (_, index) => Number(year) + 10 - index)
    .filter(y => y >= 1000 && y <= 9999);
  if (!years.includes(currentYear)) years.push(currentYear);
  return (
    <div className="flex gap-2" lang="sv">
      <select aria-label="Månad" className="h-10 min-w-0 flex-1 rounded-md border bg-background px-2 text-sm"
        value={month} onChange={event => onChange(`${year}-${event.target.value}`)}>
        {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
      </select>
      <select aria-label="År" className="h-10 rounded-md border bg-background px-2 text-sm"
        value={year} onChange={event => onChange(`${event.target.value}-${month}`)}>
        {years.map(y => <option key={y} value={y}>{y}</option>)}
      </select>
    </div>
  );
}
