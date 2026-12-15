import { sv } from 'date-fns/locale';
import { format } from 'date-fns';
import { Calendar } from './calendar';
import { isSwedishDate } from '@/lib/swedish-date';

export default function SwedishCalendar({ date, onSelect }: { date: string; onSelect: (date: string) => void }) {
  const selected = isSwedishDate(date) ? new Date(date + 'T12:00:00') : undefined;
  return <Calendar
    className="p-2 [&_th]:w-11 [&_td]:h-11 [&_td]:w-11 [&_button]:h-11 [&_button]:w-11 max-[340px]:[&_th]:w-9 max-[340px]:[&_td]:w-9 max-[340px]:[&_button]:!min-w-0 max-[340px]:[&_button]:w-9"
    mode="single" locale={sv} weekStartsOn={1} showOutsideDays={false} initialFocus
    labels={{
      labelPrevious: () => 'Föregående månad',
      labelNext: () => 'Nästa månad',
      labelDay: day => format(day, 'EEEE d MMMM yyyy', { locale: sv }),
    }}
    selected={selected} defaultMonth={selected}
    onDayClick={day => onSelect(format(day, 'yyyy-MM-dd'))}
  />;
}
