import { useEffect, useMemo, useState } from 'react';
import { Hourglass, Loader2, Play, RotateCcw, Square } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useAssignmentWaitingTimes, useChangeWaitingTime, waitingErrorMessage } from './use-waiting-times';
import {
  formatElapsed, formatMinutes, formatWaitingPeriod, reasonLabels, stopKindLabels, stopKinds, waitingDurationMinutes, waitingReasons,
  type WaitingReason, type WaitingStopKind,
} from './waiting-time';

type PendingWaiting =
  | { type: 'start'; operationId: string; stopKind: WaitingStopKind; reason: WaitingReason; note: string; startedAt: string }
  | { type: 'stop'; waitingId: string; endedAt: string };

const storageKey = (assignmentId: string) => `aurora.waiting.pending.${assignmentId}`;

function readPending(assignmentId: string): PendingWaiting | null {
  try {
    const raw = window.localStorage.getItem(storageKey(assignmentId));
    const parsed = raw ? JSON.parse(raw) as PendingWaiting : null;
    return parsed && (parsed.type === 'start' || parsed.type === 'stop') ? parsed : null;
  } catch {
    return null;
  }
}

function writePending(assignmentId: string, pending: PendingWaiting | null) {
  try {
    if (pending) window.localStorage.setItem(storageKey(assignmentId), JSON.stringify(pending));
    else window.localStorage.removeItem(storageKey(assignmentId));
  } catch {
    // Private mode or full storage: the pending state still lives in memory.
  }
}

/**
 * Driver timer for waiting at a stop. The tap time is captured on the phone and
 * kept, with the same operation key, until the server confirms it.
 */
export function DriverWaitingTimeCard({ assignmentId, canStart }: { assignmentId: string; canStart: boolean }) {
  const waitsQuery = useAssignmentWaitingTimes(assignmentId);
  const change = useChangeWaitingTime();
  const [pending, setPendingState] = useState<PendingWaiting | null>(() => readPending(assignmentId));
  // A stored, unconfirmed operation (app closed or reloaded offline) is shown with a retry.
  const [error, setError] = useState<string | null>(() => readPending(assignmentId) ? 'Den senaste ändringen av väntetiden är inte bekräftad ännu.' : null);
  const [formOpen, setFormOpen] = useState(false);
  const [stopKind, setStopKind] = useState<WaitingStopKind>('pickup');
  const [reason, setReason] = useState<WaitingReason>('queue');
  const [note, setNote] = useState('');
  const [now, setNow] = useState(() => Date.now());

  const waits = useMemo(() => waitsQuery.data ?? [], [waitsQuery.data]);
  const running = waits.find(wait => !wait.ended_at) ?? null;
  const finished = waits.filter(wait => wait.ended_at);

  const setPending = (next: PendingWaiting | null) => {
    setPendingState(next);
    writePending(assignmentId, next);
  };

  // Drop stored operations that the server has already applied (e.g. a lost response).
  useEffect(() => {
    if (!pending || !waitsQuery.isSuccess) return;
    const applied = pending.type === 'start'
      ? waits.some(wait => wait.id === pending.operationId)
      : waits.some(wait => wait.id === pending.waitingId && wait.ended_at);
    if (applied) { setPendingState(null); writePending(assignmentId, null); }
  }, [pending, waits, waitsQuery.isSuccess, assignmentId]);

  const timerStart = pending?.type === 'start' ? pending.startedAt : running?.started_at;
  const stopping = pending?.type === 'stop';
  useEffect(() => {
    if (!timerStart || stopping) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [timerStart, stopping]);

  const submit = (operation: PendingWaiting) => {
    setError(null);
    setPending(operation);
    change.mutate(
      operation.type === 'start'
        ? { type: 'record', assignmentId, operationId: operation.operationId, stopKind: operation.stopKind, reason: operation.reason, startedAt: operation.startedAt, note: operation.note }
        : { type: 'stop', assignmentId, waitingId: operation.waitingId, endedAt: operation.endedAt },
      {
        onSuccess: () => {
          setPending(null);
          setFormOpen(false);
          setNote('');
          toast.success(operation.type === 'start' ? 'Väntetiden räknas. Avsluta när arbetet kan börja.' : 'Väntetiden är sparad och syns för transportledningen.');
        },
        onError: failure => setError(waitingErrorMessage(failure)),
      },
    );
  };

  const start = () => submit({ type: 'start', operationId: crypto.randomUUID(), stopKind, reason, note: note.trim(), startedAt: new Date().toISOString() });
  const stop = () => {
    if (!running) return;
    submit({ type: 'stop', waitingId: running.id, endedAt: new Date().toISOString() });
  };
  const retry = () => { if (pending) submit(pending); };
  const discardPending = () => { setPending(null); setError(null); };

  const activeKind = pending?.type === 'start' ? pending.stopKind : running?.stop_kind;
  const activeReason = pending?.type === 'start' ? pending.reason : running?.reason;
  const isActive = Boolean(timerStart);
  const elapsed = timerStart ? (stopping && pending ? Date.parse(pending.endedAt) : now) - Date.parse(timerStart) : 0;

  if (waitsQuery.data === null) return null;
  if (!canStart && !isActive && !finished.length && !pending) return null;

  return (
    <Card className={cn(isActive && 'border-warning/30')}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base"><Hourglass className="h-4 w-4" /> Väntetid</CardTitle>
        {canStart && !isActive && <p className="text-sm text-muted-foreground">Starta när du är på plats men inte kan lasta eller lossa. Tiden syns direkt för transportledningen.</p>}
      </CardHeader>
      <CardContent className="space-y-3">
        {waitsQuery.isError && <p role="alert" className="text-sm text-destructive">{waitsQuery.error instanceof Error ? waitsQuery.error.message : 'Väntetiderna kunde inte hämtas.'}</p>}

        {isActive && activeKind && activeReason && (
          <div className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-warning" aria-live="polite">
            <p className="text-xs font-semibold uppercase tracking-wide">{stopping ? 'Avslutas' : 'Väntetid pågår'} · {stopKindLabels[activeKind]}</p>
            <p className="mt-1 font-mono text-4xl font-bold tabular-nums" aria-label="Förfluten väntetid">{formatElapsed(elapsed)}</p>
            <p className="mt-1 text-sm">{reasonLabels[activeReason]}</p>
          </div>
        )}

        {pending && error && (
          <div role="alert" className="space-y-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            <p>{error}</p>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" className="h-11" onClick={retry} disabled={change.isPending}><RotateCcw className="mr-2 h-4 w-4" />Försök igen</Button>
              <Button type="button" variant="ghost" className="h-11" onClick={discardPending} disabled={change.isPending}>{pending.type === 'start' ? 'Ångra start' : 'Fortsätt räkna'}</Button>
            </div>
          </div>
        )}

        {running && !pending && (
          <Button type="button" className="h-14 w-full text-base" onClick={stop} disabled={change.isPending}>
            {change.isPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Square className="mr-2 h-5 w-5" />} Avsluta väntetid
          </Button>
        )}

        {canStart && !isActive && !formOpen && (
          <Button type="button" variant="outline" className="h-12 w-full" onClick={() => setFormOpen(true)} disabled={waitsQuery.isLoading}>
            <Play className="mr-2 h-4 w-4" /> Starta väntetid
          </Button>
        )}

        {canStart && !isActive && formOpen && (
          <div className="space-y-3 rounded-xl border bg-muted/30 p-3">
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Var väntar du?</legend>
              <div className="grid grid-cols-3 gap-2">
                {stopKinds.map(kind => (
                  <Button key={kind} type="button" variant={stopKind === kind ? 'default' : 'outline'} className="h-11" aria-pressed={stopKind === kind} onClick={() => setStopKind(kind)}>
                    {stopKindLabels[kind]}
                  </Button>
                ))}
              </div>
            </fieldset>
            <div className="space-y-1.5">
              <Label htmlFor={`waiting-reason-${assignmentId}`}>Orsak</Label>
              <Select value={reason} onValueChange={value => setReason(value as WaitingReason)}>
                <SelectTrigger id={`waiting-reason-${assignmentId}`} className="h-12"><SelectValue /></SelectTrigger>
                <SelectContent>{waitingReasons.map(item => <SelectItem key={item} value={item}>{reasonLabels[item]}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`waiting-note-${assignmentId}`}>Anteckning (valfri)</Label>
              <Input id={`waiting-note-${assignmentId}`} className="h-12" maxLength={1000} value={note} onChange={event => setNote(event.target.value)} placeholder="T.ex. kö vid port 3" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="ghost" className="h-12" onClick={() => setFormOpen(false)}>Avbryt</Button>
              <Button type="button" className="h-12" onClick={start} disabled={change.isPending}>
                {change.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />} Starta nu
              </Button>
            </div>
          </div>
        )}

        {finished.length > 0 && (
          <ul className="divide-y rounded-xl border text-sm" aria-label="Registrerade väntetider">
            {finished.map(wait => (
              <li key={wait.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className="min-w-0"><span className="font-medium">{stopKindLabels[wait.stop_kind]}</span><span className="block text-xs text-muted-foreground">{formatWaitingPeriod(wait)}</span></span>
                <span className="shrink-0 font-mono tabular-nums">{formatMinutes(waitingDurationMinutes(wait))}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
