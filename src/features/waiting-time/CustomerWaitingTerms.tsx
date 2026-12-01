import { useState } from 'react';
import { Hourglass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useUpdateCustomer } from '@/hooks/useData';
import type { TablesUpdate } from '@/integrations/supabase/types';
import { billableWaitingMinutes, formatMinutes, parseWaitingTerms, waitingTermsFromCustomer } from './waiting-time';

const EXAMPLE_MINUTES = 45;

/** Customer-specific waiting terms. An empty price keeps waiting time off the invoice. */
export function CustomerWaitingTerms({ customer }: { customer: { id: string } }) {
  // The columns arrive with migration 0003; before that there is nothing to configure.
  if (!('waiting_free_minutes' in customer)) return null;
  return <WaitingTermsForm customer={customer} />;
}

function WaitingTermsForm({ customer }: { customer: { id: string } }) {
  const update = useUpdateCustomer();
  const terms = waitingTermsFromCustomer(customer);
  const [price, setPrice] = useState(terms.pricePerHour === null ? '' : String(terms.pricePerHour).replace('.', ','));
  const [free, setFree] = useState(String(terms.freeMinutes));
  const [increment, setIncrement] = useState(String(terms.incrementMinutes));
  const [error, setError] = useState<string | null>(null);
  const parsed = parseWaitingTerms(price, free, increment);
  const example = parsed.error === null
    ? billableWaitingMinutes(EXAMPLE_MINUTES, { freeMinutes: parsed.value.waiting_free_minutes, incrementMinutes: parsed.value.waiting_billing_increment_minutes })
    : null;
  const examplePrice = parsed.error === null && parsed.value.waiting_price_per_hour !== null && example !== null
    ? Math.round((example / 60) * parsed.value.waiting_price_per_hour * 100) / 100 : null;

  const save = () => {
    if (parsed.error !== null) return setError(parsed.error);
    setError(null);
    update.mutate({ id: customer.id, ...(parsed.value as TablesUpdate<'customers'>) });
  };

  return (
    <Card>
      <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Hourglass className="h-4 w-4" /> Väntetid</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">Förarens registrerade väntetid blir egna fakturarader för kunden. Lämna timpriset tomt om väntetid inte ska faktureras.</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2"><Label htmlFor="waiting-price">Timpris väntetid (kr)</Label><Input id="waiting-price" inputMode="decimal" value={price} onChange={event => setPrice(event.target.value)} placeholder="Faktureras inte" /></div>
          <div className="space-y-2"><Label htmlFor="waiting-free">Fri väntetid per stopp (min)</Label><Input id="waiting-free" inputMode="numeric" value={free} onChange={event => setFree(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="waiting-increment">Debiteras per påbörjade (min)</Label><Input id="waiting-increment" inputMode="numeric" value={increment} onChange={event => setIncrement(event.target.value)} /></div>
        </div>
        {example !== null && (
          <p className="rounded-lg bg-muted/50 p-3 text-sm">
            Exempel: {EXAMPLE_MINUTES} min väntan vid ett stopp ger {formatMinutes(example)} att debitera
            {examplePrice !== null ? ` = ${examplePrice.toLocaleString('sv-SE')} kr exkl. moms.` : ' (inget timpris angivet).'}
          </p>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="button" onClick={save} disabled={update.isPending}>{update.isPending ? 'Sparar…' : 'Spara väntetidsvillkor'}</Button>
      </CardContent>
    </Card>
  );
}
