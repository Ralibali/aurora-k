import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatSwedishDateTime } from '@/lib/format';
import { containerSize, daysLabel, mapUrl, movementLabel, placeLabel, statusInfo, type Container, type MovementForm, type ReportAction } from './container';
import { ContainerUpdate } from './ContainerUpdate';
import { HISTORY_LIMIT, useContainerHistory } from './use-containers';

function Row({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return <div className="grid gap-0.5 sm:grid-cols-[9rem_1fr]"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="whitespace-pre-wrap break-words">{value}</dd></div>;
}

export function ContainerDetails({ container, start, customerNames }: { container: Container; customerNames?: string[]; start?: { action: ReportAction; form?: Partial<MovementForm> } }) {
  // The job's step is offered once. After that the container shows its own steps.
  const [done, setDone] = useState(false);
  const history = useContainerHistory(container.id);
  const status = statusInfo[container.status];
  const map = mapUrl(container);
  return (
    <div className="space-y-5">
      <Card><CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-3"><Badge variant={status.badge} className="text-sm">{status.label}</Badge><span className="text-sm text-muted-foreground">{daysLabel(container.status_since)}</span></div>
        <dl className="space-y-3">
          <Row label="Plats" value={placeLabel(container)} />
          <Row label="Kund" value={container.customer_name} />
          <Row label="Projektnummer" value={container.project_number} />
          <Row label="Anteckning" value={container.note} />
          <Row label="Typ" value={containerSize(container)} />
          <Row label="Senast ändrad" value={[formatSwedishDateTime(container.updated_at), container.updated_by_name].filter(Boolean).join(', ')} />
        </dl>
        {map && <Button asChild variant="outline" className="h-12 w-full sm:w-auto"><a href={map} target="_blank" rel="noopener noreferrer"><MapPin className="mr-2 h-4 w-4" />Visa på kartan</a></Button>}
      </CardContent></Card>

      <Card><CardContent className="p-5"><ContainerUpdate key={`${container.id}:${container.updated_at}`} container={container} customerNames={customerNames} start={done ? undefined : start} onSaved={() => setDone(true)} /></CardContent></Card>

      <Card>
        <CardHeader><CardTitle className="text-lg">Historik</CardTitle></CardHeader>
        <CardContent>
          {history.isLoading ? <p role="status" className="text-sm text-muted-foreground">Hämtar historiken…</p>
            : history.isError ? <div role="alert" className="space-y-3 text-sm"><p>Historiken kunde inte hämtas.</p><Button variant="outline" onClick={() => void history.refetch()}>Försök igen</Button></div>
            : <ol className="divide-y">{(history.data ?? []).map(row => {
              const rowMap = mapUrl(row);
              return <li key={row.id} className="space-y-1 py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4"><strong className="font-semibold">{movementLabel[row.action]}</strong><time dateTime={row.created_at} className="text-sm text-muted-foreground">{formatSwedishDateTime(row.created_at)}</time></div>
                {(row.address || row.lat !== null) && <p className="break-words text-sm">{placeLabel(row)}</p>}
                {(row.customer_name || row.project_number) && <p className="break-words text-sm">{[row.customer_name, row.project_number && `projekt ${row.project_number}`].filter(Boolean).join(', ')}</p>}
                {row.note && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{row.note}</p>}
                <p className="flex flex-wrap items-center gap-x-4 text-sm text-muted-foreground">{row.reporter_name}{rowMap && <a href={rowMap} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">Karta</a>}</p>
              </li>;
            })}</ol>}
          {history.data?.length === HISTORY_LIMIT && <p className="pt-4 text-sm text-muted-foreground">De {HISTORY_LIMIT} senaste händelserna visas.</p>}
        </CardContent>
      </Card>
    </div>
  );
}
