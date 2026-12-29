import { useState } from 'react';
import { Container } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useContainers } from '@/features/containers/use-containers';
import { useUpdateCustomer } from '@/hooks/useData';
import type { TablesUpdate } from '@/integrations/supabase/types';
import { customerRentTerms, parseFreeDays, parsePrice, priceText } from './rent';

/** Shown only for companies with containers. */
export function CustomerRentTerms({ customer }: { customer: { id: string } }) {
  const { data: containers } = useContainers();
  if (!containers?.length || !('container_free_days' in customer)) return null;
  return <TermsForm customer={customer} />;
}

function TermsForm({ customer }: { customer: { id: string } }) {
  const update = useUpdateCustomer();
  const terms = customerRentTerms(customer);
  const [price, setPrice] = useState(priceText(terms.dayPrice));
  const [free, setFree] = useState(String(terms.freeDays));
  const [error, setError] = useState('');
  const save = (event: React.FormEvent) => {
    event.preventDefault();
    const dayPrice = parsePrice(price);
    const freeDays = parseFreeDays(free);
    if (dayPrice === undefined) return setError('Skriv priset som ett tal, eller lämna fältet tomt.');
    if (freeDays === undefined) return setError('Fria dygn anges i hela dygn, 0–365.');
    setError('');
    update.mutate({ id: customer.id, container_day_price: dayPrice, container_free_days: freeDays ?? 0 } as TablesUpdate<'customers'> & { id: string });
  };
  return (
    <Card>
      <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Container className="h-4 w-4" /> Containerhyra</CardTitle></CardHeader>
      <CardContent><form onSubmit={save} noValidate className="space-y-4">
        <p className="text-sm text-muted-foreground">Lämna priset tomt om kunden betalar enligt prislistan.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="rent-price">Kundens dygnspris (kr)</Label><Input id="rent-price" inputMode="decimal" placeholder="Prislistan" value={price} onChange={e => setPrice(e.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="rent-free">Fria dygn per utställning</Label><Input id="rent-free" inputMode="numeric" value={free} onChange={e => setFree(e.target.value)} /></div>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={update.isPending}>{update.isPending ? 'Sparar…' : 'Spara hyresvillkor'}</Button>
      </form></CardContent>
    </Card>
  );
}
