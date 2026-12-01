import { Hourglass } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useCompanyWaits } from './use-waiting-times';
import { formatMinutes, monthRange, waitingByCustomer } from './waiting-time';

const sek = (value: number) => new Intl.NumberFormat('sv-SE', { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }).format(value);

/** Waiting time per customer for one month: where time is lost and what it is worth. */
export function WaitingTimeReport({ month, assignments, customers }: {
  month: string;
  assignments: { id: string; customer_id: string | null }[];
  customers: ({ id: string; name: string } & Record<string, unknown>)[];
}) {
  const range = monthRange(month);
  const waits = useCompanyWaits(range.from, range.to);
  if (waits.data === null) return null;
  const rows = waitingByCustomer(waits.data ?? [], assignments, customers);
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Hourglass className="h-4 w-4" /> Väntetid per kund</CardTitle></CardHeader>
      <CardContent className="p-0">
        {waits.isLoading && <p role="status" className="px-6 pb-6 text-sm text-muted-foreground">Hämtar väntetider…</p>}
        {waits.isError && <p role="alert" className="px-6 pb-6 text-sm text-destructive">Väntetiderna kunde inte hämtas.</p>}
        {waits.isSuccess && rows.length === 0 && <p className="px-6 pb-6 text-sm text-muted-foreground">Ingen avslutad väntetid registrerad den här månaden.</p>}
        {rows.length > 0 && (
          <Table>
            <TableHeader><TableRow><TableHead>Kund</TableHead><TableHead className="text-right">Stopp med väntan</TableHead><TableHead className="text-right">Total väntetid</TableHead><TableHead className="text-right">Snitt per stopp</TableHead><TableHead className="text-right">Över 30 min</TableHead><TableHead className="text-right">Debiterbart</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map(row => (
                <TableRow key={row.customerId}>
                  <TableCell className="font-medium">{row.customerName}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.stops}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMinutes(row.totalMinutes)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMinutes(row.averageMinutes)}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.longStops}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.billableAmount === null ? <span className="text-muted-foreground">Inget pris</span> : sek(row.billableAmount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
