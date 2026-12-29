import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AdminLayout } from '@/components/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { SwedishDateInput } from '@/components/ui/swedish-date-input';
import { useContainers } from '@/features/containers/use-containers';
import { getStockholmDateKey } from '@/features/dispatch/dispatch-utils';
import { useCustomers } from '@/hooks/useData';
import { isSwedishDate } from '@/lib/swedish-date';
import { PriceList } from './PriceList';
import { money, nightsText, rentDue, rentProblem, rentalTerms, type RentDue, type Rental } from './rent';
import { RentalDialog } from './RentalDialog';
import { useContainerRent } from './use-container-rent';

type Row = { rental: Rental; due: RentDue; problem: string | null };

export default function ContainerRentPage() {
  const today = getStockholmDateKey();
  const [until, setUntil] = useState(today);
  const [editing, setEditing] = useState<Rental | null>(null);
  const rent = useContainerRent();
  const containers = useContainers();
  const customersQuery = useCustomers();
  const customers = useMemo(() => customersQuery.data ?? [], [customersQuery.data]);
  const validUntil = isSwedishDate(until) && until <= today;
  const queries = [rent, containers, customersQuery];
  const ready = queries.every(query => query.data);
  const failed = !ready && queries.some(query => query.isError);

  const { groups, rest } = useMemo(() => {
    const rows: Row[] = [];
    const other: Rental[] = [];
    for (const rental of rent.data?.rentals ?? []) {
      const due = validUntil ? rentDue(rental, customers.find(c => c.id === rental.customer_id), rent.data!.rates, until) : null;
      if (due && due.billableNights > 0) rows.push({ rental, due, problem: rentProblem(rental, due) });
      else if (!rental.ended_on) other.push(rental);
    }
    const byCustomer = new Map<string, Row[]>();
    for (const row of rows) byCustomer.set(row.rental.customer_id ?? '', [...(byCustomer.get(row.rental.customer_id ?? '') ?? []), row]);
    return {
      groups: [...byCustomer.entries()].map(([id, items]) => ({ id, name: customers.find(c => c.id === id)?.name ?? 'Kund saknas', items: items.sort((a, b) => (a.rental.container?.number ?? '').localeCompare(b.rental.container?.number ?? '', 'sv', { numeric: true })) }))
        .sort((a, b) => Number(!!a.id) - Number(!!b.id) || a.name.localeCompare(b.name, 'sv')),
      rest: other,
    };
  }, [rent.data, customers, until, validUntil]);

  return (
    <AdminLayout title="Containerhyra" description="Dygn och belopp som inte är fakturerade">
      <div className="max-w-4xl space-y-6">
        <Button asChild variant="ghost"><Link to="/admin/containers"><ArrowLeft className="mr-2 h-4 w-4" />Alla containrar</Link></Button>
        {failed ? <div role="alert" className="space-y-3"><p>Hyran kunde inte hämtas.</p><Button variant="outline" onClick={() => queries.forEach(query => void query.refetch())}>Försök igen</Button></div>
          : !ready ? <div role="status" className="space-y-3"><span className="sr-only">Hämtar hyran…</span><Skeleton className="h-24 w-full" /><Skeleton className="h-40 w-full" /></div>
          : <>
            <section aria-label="Period" className="space-y-2 rounded-2xl border bg-card p-5">
              <Label htmlFor="rent-until">Räkna dygn fram till</Label>
              <SwedishDateInput id="rent-until" type="date" value={until} onValueChange={setUntil} />
              <p className="text-sm text-muted-foreground">Ett dygn är en natt. Välj den 1:a för att ta med hela månaden före.</p>
              {!validUntil && <p role="alert" className="text-sm text-destructive">Välj i dag eller ett tidigare datum.</p>}
            </section>
            {validUntil && groups.length === 0 && <p className="rounded-2xl border bg-card p-6 text-center text-muted-foreground">Ingen hyra att fakturera fram till {until}.</p>}
            {groups.map(group => {
              const clear = group.items.filter(row => !row.problem);
              const total = clear.reduce((sum, row) => sum + (row.due.amount ?? 0), 0);
              return <section key={group.id} aria-label={group.name} className="overflow-hidden rounded-2xl border bg-card">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
                  <div><h2 className="break-words text-lg font-semibold">{group.name}</h2>{group.id && clear.length > 0 && <p className="text-sm text-muted-foreground">{money(total)} exkl. moms</p>}</div>
                  {group.id && clear.length > 0 && <Button asChild><Link to={`/admin/invoices/new?${new URLSearchParams({ customer: group.id, rentals: clear.map(row => row.rental.id).join(','), until })}`}>Gå till fakturan</Link></Button>}
                </div>
                <ul className="divide-y">{group.items.map(({ rental, due, problem }) => <li key={rental.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
                  <div className="min-w-0 space-y-1">
                    <p className="flex flex-wrap items-center gap-2"><strong className="break-words font-semibold">{rental.container?.number}</strong>{!rental.ended_on && <Badge variant="info">Står kvar</Badge>}{problem && <Badge variant="warning">{problem}</Badge>}</p>
                    <p className="text-sm">{due.from} – {due.to}: {nightsText(due.nights)}{due.freeNights > 0 && `, varav ${due.freeNights} fria`}</p>
                    <p className="break-words text-sm text-muted-foreground">{[!rental.customer_id && rental.customer_name, rental.address, rental.project_number && `projekt ${rental.project_number}`].filter(Boolean).join(', ')}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3"><p className="text-sm tabular-nums">{due.amount === null ? nightsText(due.billableNights) : <>{due.billableNights} × {money(due.dayPrice!)} = <strong className="font-semibold">{money(due.amount)}</strong></>}</p><Button variant="outline" onClick={() => setEditing(rental)} aria-label={`Ändra hyran för ${rental.container?.number}`}>Ändra</Button></div>
                </li>)}</ul>
              </section>;
            })}
            {validUntil && rest.length > 0 && <section aria-label="Ute utan ny hyra" className="overflow-hidden rounded-2xl border bg-card">
              <div className="border-b p-5"><h2 className="text-lg font-semibold">Ute, inget att fakturera än</h2></div>
              <ul className="divide-y">{rest.map(rental => <li key={rental.id} className="flex flex-wrap items-center justify-between gap-3 p-5"><div className="min-w-0"><p className="font-semibold">{rental.container?.number}</p><p className="break-words text-sm text-muted-foreground">{[rental.customer_name || 'Kund saknas', `ut ${rental.started_on}`, !rental.billable && 'gratis'].filter(Boolean).join(', ')}</p></div><Button variant="outline" onClick={() => setEditing(rental)} aria-label={`Ändra hyran för ${rental.container?.number}`}>Ändra</Button></li>)}</ul>
            </section>}
            <PriceList containers={containers.data ?? []} rates={rent.data?.rates ?? []} />
          </>}
      </div>
      {editing && <RentalDialog key={editing.id} rental={editing} terms={rentalTerms({ ...editing, day_price: null, free_days: null }, customers.find(c => c.id === editing.customer_id), rent.data?.rates ?? [])} customers={customers} onClose={() => setEditing(null)} />}
    </AdminLayout>
  );
}
