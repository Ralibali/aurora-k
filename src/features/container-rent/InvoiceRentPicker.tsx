import { Checkbox } from '@/components/ui/checkbox';
import { money, nightsText, type RentDue, type Rental } from './rent';

export type InvoiceRent = { rental: Rental; due: RentDue };

export function InvoiceRentPicker({ rents, selected, onToggle }: { rents: InvoiceRent[]; selected: string[]; onToggle: (id: string) => void }) {
  if (!rents.length) return null;
  return (
    <fieldset className="rounded-lg border">
      <legend className="ml-3 px-1 font-medium">Containerhyra</legend>
      <ul className="divide-y">{rents.map(({ rental, due }) => <li key={rental.id}><label className="flex cursor-pointer items-start gap-3 p-4">
        <Checkbox className="mt-0.5" checked={selected.includes(rental.id)} onCheckedChange={() => onToggle(rental.id)} aria-label={`Välj hyra för ${rental.container?.number}`} />
        <span className="min-w-0 flex-1"><span className="block font-medium">{rental.container?.number}</span><span className="block text-sm text-muted-foreground">{due.from} – {due.to}: {nightsText(due.nights)}{due.freeNights > 0 && `, varav ${due.freeNights} fria`}</span></span>
        <span className="whitespace-nowrap tabular-nums">{money(due.amount ?? 0)}</span>
      </label></li>)}</ul>
    </fieldset>
  );
}
