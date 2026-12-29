import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SwedishDateInput } from '@/components/ui/swedish-date-input';
import { isSwedishDate } from '@/lib/swedish-date';
import { parseFreeDays, parsePrice, priceText, type Rental, type RentTerms } from './rent';
import { useAdjustRental } from './use-container-rent';

type Props = { rental: Rental; terms: RentTerms; customers: { id: string; name: string }[]; onClose: () => void };

export function RentalDialog({ rental, terms, customers, onClose }: Props) {
  const adjust = useAdjustRental();
  const charged = rental.charges.length > 0;
  const [customerId, setCustomerId] = useState(rental.customer_id ?? '');
  const [start, setStart] = useState(rental.started_on);
  const [end, setEnd] = useState(rental.ended_on ?? '');
  const [price, setPrice] = useState(priceText(rental.day_price === null ? null : Number(rental.day_price)));
  const [free, setFree] = useState(rental.free_days === null ? '' : String(rental.free_days));
  const [billable, setBillable] = useState(rental.billable);
  const [error, setError] = useState('');
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const dayPrice = parsePrice(price);
    const freeDays = parseFreeDays(free);
    if (!isSwedishDate(start) || (rental.ended_on && !isSwedishDate(end))) return setError('Skriv datumen som ÅÅÅÅ-MM-DD.');
    if (rental.ended_on && end < start) return setError('Slutdatumet kan inte vara före startdatumet.');
    if (dayPrice === undefined) return setError('Skriv priset som ett tal, eller lämna fältet tomt.');
    if (freeDays === undefined) return setError('Fria dygn anges i hela dygn, 0–365.');
    try {
      await adjust.mutateAsync({ id: rental.id, startedOn: start, endedOn: rental.ended_on ? end : null, customerId: customerId || null, dayPrice, freeDays, billable });
      onClose();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Hyran sparades inte. Försök igen.'); }
  };
  return (
    <Dialog open onOpenChange={value => { if (!value && !adjust.isPending) onClose(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>Hyra för {rental.container?.number}</DialogTitle><DialogDescription>{charged ? 'En del är redan fakturerad. Därför går bara slutdatum och pris att ändra.' : 'Datumen kommer från förarnas flyttar.'}</DialogDescription></DialogHeader>
        <form onSubmit={save} noValidate className="space-y-4">
          <div className="space-y-2"><Label htmlFor="rental-customer">Kund</Label>
            <select id="rental-customer" className="h-12 w-full rounded-xl border bg-background px-3 text-base disabled:opacity-60" disabled={charged} value={customerId} onChange={e => setCustomerId(e.target.value)}>
              <option value="">{rental.customer_name ? `Välj kund (föraren skrev ”${rental.customer_name}”)` : 'Välj kund'}</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="rental-start">Ut</Label><SwedishDateInput id="rental-start" type="date" disabled={charged} value={start} onValueChange={setStart} /></div>
            {rental.ended_on ? <div className="space-y-2"><Label htmlFor="rental-end">Hem</Label><SwedishDateInput id="rental-end" type="date" value={end} onValueChange={setEnd} /></div>
              : <p className="self-end pb-3 text-sm text-muted-foreground">Står kvar hos kunden</p>}
            <div className="space-y-2"><Label htmlFor="rental-price">Eget dygnspris (kr)</Label><Input id="rental-price" inputMode="decimal" placeholder={terms.dayPrice === null ? 'Pris saknas' : priceText(terms.dayPrice)} value={price} onChange={e => setPrice(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="rental-free">Egna fria dygn</Label><Input id="rental-free" inputMode="numeric" disabled={charged} placeholder={String(terms.freeDays)} value={free} onChange={e => setFree(e.target.value)} /></div>
          </div>
          <p className="text-sm text-muted-foreground">Tomma fält följer kundens villkor och prislistan.</p>
          <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5 accent-primary" disabled={charged} checked={!billable} onChange={e => setBillable(!e.target.checked)} />Ta inte betalt för den här utställningen</label>
          {error && <p role="alert" className="rounded-xl border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          <Button type="submit" className="h-12 w-full" disabled={adjust.isPending}>{adjust.isPending ? 'Sparar…' : 'Spara'}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
