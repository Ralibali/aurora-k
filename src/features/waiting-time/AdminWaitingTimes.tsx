import { stockholmDateTimeIso, stockholmInputValue } from '@/lib/swedish-date';
import { SwedishDateInput } from '@/components/ui/swedish-date-input';
import { useState } from 'react';
import { Hourglass, Loader2, Plus, Square } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useAssignmentWaitingTimes, useChangeWaitingTime, waitingErrorMessage } from './use-waiting-times';
import {
  formatMinutes, formatWaitingPeriod, reasonLabels, stopKindLabels, stopKinds, summarizeWaiting, waitingCharge,
  waitingPeriodError, waitingReasons, waitingTermsFromCustomer, type WaitingReason, type WaitingStopKind, type WaitingTime,
} from './waiting-time';

const sek = (value: number) => new Intl.NumberFormat('sv-SE', { style: 'currency', currency: 'SEK', maximumFractionDigits: 2 }).format(value);
// Preserve the original precision and offset when only adjusting the note.
const toIso = (local: string, original?: string | null) =>
  original && stockholmInputValue(original) === local ? original : stockholmDateTimeIso(local) ?? '';

function AdjustForm({ wait, assignmentId, onDone }: { wait: WaitingTime; assignmentId: string; onDone: () => void }) {
  const change = useChangeWaitingTime();
  const [start, setStart] = useState(stockholmInputValue(wait.started_at));
  const [end, setEnd] = useState(stockholmInputValue(wait.ended_at ?? new Date().toISOString()));
  const [billable, setBillable] = useState(wait.billable);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const save = () => {
    const startedAt = toIso(start, wait.started_at);
    const endedAt = toIso(end, wait.ended_at);
    const periodError = waitingPeriodError(startedAt, endedAt);
    if (periodError) return setError(periodError);
    if (!note.trim()) return setError('Beskriv varför väntetiden justeras.');
    change.mutate({ type: 'adjust', assignmentId, waitingId: wait.id, startedAt, endedAt, billable, note }, {
      onSuccess: () => { toast.success('Väntetiden är justerad och ändringen loggad.'); onDone(); },
      onError: failure => setError(waitingErrorMessage(failure)),
    });
  };
  return (
    <div className="mt-3 space-y-3 rounded-lg border bg-muted/30 p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor={`adjust-start-${wait.id}`}>Start</Label><SwedishDateInput id={`adjust-start-${wait.id}`} type="datetime-local" value={start} onValueChange={setStart} /></div>
        <div className="space-y-1.5"><Label htmlFor={`adjust-end-${wait.id}`}>Slut</Label><SwedishDateInput id={`adjust-end-${wait.id}`} type="datetime-local" value={end} onValueChange={setEnd} /></div>
      </div>
      <div className="flex items-center justify-between gap-3"><Label htmlFor={`adjust-billable-${wait.id}`}>Debiteras kunden</Label><Switch id={`adjust-billable-${wait.id}`} checked={billable} onCheckedChange={setBillable} /></div>
      <div className="space-y-1.5"><Label htmlFor={`adjust-note-${wait.id}`}>Orsak till justeringen</Label><Textarea id={`adjust-note-${wait.id}`} rows={2} maxLength={500} value={note} onChange={event => setNote(event.target.value)} placeholder="T.ex. föraren glömde avsluta, enligt grindlogg 10:42" /></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2"><Button type="button" size="sm" onClick={save} disabled={change.isPending}>{change.isPending ? 'Sparar…' : 'Spara justering'}</Button><Button type="button" size="sm" variant="ghost" onClick={onDone}>Avbryt</Button></div>
    </div>
  );
}

function RecordForm({ assignmentId, onDone }: { assignmentId: string; onDone: () => void }) {
  const change = useChangeWaitingTime();
  const [operationId] = useState(() => crypto.randomUUID());
  const [stopKind, setStopKind] = useState<WaitingStopKind>('pickup');
  const [reason, setReason] = useState<WaitingReason>('queue');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const save = () => {
    const startedAt = toIso(start);
    const endedAt = toIso(end);
    const periodError = waitingPeriodError(startedAt, endedAt);
    if (periodError) return setError(periodError);
    change.mutate({ type: 'record', assignmentId, operationId, stopKind, reason, startedAt, endedAt, note }, {
      onSuccess: () => { toast.success('Väntetiden är registrerad.'); onDone(); },
      onError: failure => setError(waitingErrorMessage(failure)),
    });
  };
  return (
    <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><Label>Stopp</Label><Select value={stopKind} onValueChange={value => setStopKind(value as WaitingStopKind)}><SelectTrigger aria-label="Stopp"><SelectValue /></SelectTrigger><SelectContent>{stopKinds.map(kind => <SelectItem key={kind} value={kind}>{stopKindLabels[kind]}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label>Orsak</Label><Select value={reason} onValueChange={value => setReason(value as WaitingReason)}><SelectTrigger aria-label="Orsak"><SelectValue /></SelectTrigger><SelectContent>{waitingReasons.map(item => <SelectItem key={item} value={item}>{reasonLabels[item]}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label htmlFor={`record-start-${assignmentId}`}>Start</Label><SwedishDateInput id={`record-start-${assignmentId}`} type="datetime-local" value={start} onValueChange={setStart} /></div>
        <div className="space-y-1.5"><Label htmlFor={`record-end-${assignmentId}`}>Slut</Label><SwedishDateInput id={`record-end-${assignmentId}`} type="datetime-local" value={end} onValueChange={setEnd} /></div>
      </div>
      <div className="space-y-1.5"><Label htmlFor={`record-note-${assignmentId}`}>Anteckning (valfri)</Label><Input id={`record-note-${assignmentId}`} maxLength={1000} value={note} onChange={event => setNote(event.target.value)} placeholder="T.ex. föraren ringde in väntetiden" /></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2"><Button type="button" size="sm" onClick={save} disabled={change.isPending}>{change.isPending ? 'Sparar…' : 'Registrera'}</Button><Button type="button" size="sm" variant="ghost" onClick={onDone}>Avbryt</Button></div>
    </div>
  );
}

/** Waiting time review for transport managers: totals, adjustments and billing basis. */
export function AdminWaitingTimes({ assignmentId, customer, invoiced, cancelled }: {
  assignmentId: string;
  customer: unknown;
  invoiced: boolean;
  cancelled: boolean;
}) {
  const waitsQuery = useAssignmentWaitingTimes(assignmentId, { refetchInterval: 30_000 });
  const change = useChangeWaitingTime();
  const [adjusting, setAdjusting] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const terms = waitingTermsFromCustomer(customer);
  const waits = waitsQuery.data ?? [];
  const summary = summarizeWaiting(waits, terms);
  const locked = invoiced || cancelled;
  if (waitsQuery.data === null) return null;

  const stopNow = (wait: WaitingTime) => change.mutate(
    { type: 'stop', assignmentId, waitingId: wait.id, endedAt: new Date().toISOString() },
    { onSuccess: () => toast.success('Väntetiden är avslutad.'), onError: failure => toast.error(waitingErrorMessage(failure)) },
  );

  return (
    <section aria-label="Väntetid" className="space-y-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-semibold"><Hourglass className="h-4 w-4" /> Väntetid</p>
        {waits.length > 0 && (
          <p className="text-sm tabular-nums text-muted-foreground">
            {formatMinutes(summary.totalMinutes)} totalt
            {terms.pricePerHour !== null && ` · ${formatMinutes(summary.billableMinutes)} debiteras · ${sek(summary.amount)}`}
          </p>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {terms.pricePerHour === null
          ? 'Kunden har inget väntetidspris. Väntetiden visas men faktureras inte – ange pris under kundens prissättning.'
          : `${sek(terms.pricePerHour)}/h efter ${terms.freeMinutes} min fri väntetid per stopp, per påbörjade ${terms.incrementMinutes} min.`}
      </p>
      {waitsQuery.isError && <p role="alert" className="text-sm text-destructive">{waitsQuery.error instanceof Error ? waitsQuery.error.message : 'Väntetiderna kunde inte hämtas.'}</p>}
      {waitsQuery.isLoading && <p role="status" className="text-sm text-muted-foreground">Hämtar väntetider…</p>}
      {waitsQuery.isSuccess && waits.length === 0 && !recording && <p className="text-sm text-muted-foreground">Ingen väntetid registrerad.</p>}

      {waits.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {waits.map(wait => {
            const charge = waitingCharge(wait, terms);
            return (
              <li key={wait.id} className="p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{stopKindLabels[wait.stop_kind]} · {reasonLabels[wait.reason]}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">{formatWaitingPeriod(wait)} · {formatMinutes(charge.durationMinutes)}{terms.pricePerHour !== null && !charge.running && wait.billable ? ` · ${formatMinutes(charge.billableMinutes)} debiteras` : ''}</p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {charge.running && <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100">Pågår</Badge>}
                    {!wait.billable && <Badge variant="secondary">Debiteras ej</Badge>}
                    {wait.adjusted_at && <Badge variant="outline">Justerad</Badge>}
                  </div>
                </div>
                {wait.note && <p className="mt-1 text-sm">{wait.note}</p>}
                {wait.adjustment_note && <p className="mt-1 text-xs text-muted-foreground">Justering: {wait.adjustment_note}</p>}
                {!locked && (
                  <div className="mt-2 flex gap-2">
                    {charge.running
                      ? <Button type="button" size="sm" variant="outline" onClick={() => stopNow(wait)} disabled={change.isPending}>{change.isPending ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Square className="mr-1 h-3.5 w-3.5" />}Avsluta nu</Button>
                      : adjusting !== wait.id && <Button type="button" size="sm" variant="ghost" onClick={() => setAdjusting(wait.id)}>Justera</Button>}
                  </div>
                )}
                {adjusting === wait.id && <AdjustForm wait={wait} assignmentId={assignmentId} onDone={() => setAdjusting(null)} />}
              </li>
            );
          })}
        </ul>
      )}

      {locked
        ? <p className="text-xs text-muted-foreground">{invoiced ? 'Uppdraget är fakturerat. Väntetiden är låst.' : 'Uppdraget är avbokat.'}</p>
        : recording
          ? <RecordForm assignmentId={assignmentId} onDone={() => setRecording(false)} />
          : <Button type="button" size="sm" variant="outline" onClick={() => setRecording(true)}><Plus className="mr-1 h-3.5 w-3.5" />Registrera väntetid</Button>}
    </section>
  );
}
