import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SwedishDateInput } from '@/components/ui/swedish-date-input';
import { useAssignments } from '@/hooks/useData';
import type { DispatchDriver } from './AssignDriverDialog';
import { formatStockholmTime, getDriverConflicts, getStockholmDateKey } from './dispatch-utils';
import { formatPlan, moveEnd, planInstant, type PlanChange, type PlannedJob } from './reschedule';
import { useReschedule } from './useReschedule';

type Props = {
  job: PlannedJob;
  targetDate?: string;
  driver?: DispatchDriver;
  demo?: { jobs: PlannedJob[]; save: (change: PlanChange) => void };
  onClose: () => void;
};

export function RescheduleDialog({ job, targetDate, driver, demo, onClose }: Props) {
  const save = useReschedule();
  const assignments = useAssignments();
  const [date, setDate] = useState(targetDate ?? getStockholmDateKey(job.scheduled_start));
  const [time, setTime] = useState(formatStockholmTime(job.scheduled_start));
  const [withEnd, setWithEnd] = useState(!!job.scheduled_end);
  const [manualEnd, setManualEnd] = useState<{ date: string; time: string } | null>(null);
  const [acknowledged, setAcknowledged] = useState('');
  const start = planInstant(date, time, job.scheduled_start);
  const shifted = moveEnd(job, start);
  const endFields = manualEnd ?? {
    date: shifted ? getStockholmDateKey(shifted) : date,
    time: shifted ? formatStockholmTime(shifted) : '',
  };
  const end = withEnd ? planInstant(endFields.date, endFields.time, shifted ?? job.scheduled_end) : null;
  const driverId = driver?.id ?? job.assigned_driver_id;
  const changingDriver = !!driverId && driverId !== job.assigned_driver_id;
  const driverName = driver?.full_name ?? job.driver?.full_name;
  const changed = changingDriver || Date.parse(job.scheduled_start) !== Date.parse(start ?? '')
    || (job.scheduled_end ? Date.parse(job.scheduled_end) !== Date.parse(end ?? '') : !!end);
  const error = !start || (withEnd && !end) ? 'Ange giltigt datum och klockslag i svensk tid.'
    : end && Date.parse(end) <= Date.parse(start) ? 'Sluttiden måste vara efter starttiden.' : '';

  const jobs = demo?.jobs ?? assignments.data ?? [];
  const conflicts = !error && driverId ? getDriverConflicts([
    ...jobs.filter(item => item.id !== job.id), { ...job, scheduled_start: start, scheduled_end: end },
  ], [job.id], driverId)[0]?.conflictsWith ?? [] : [];
  const unavailable = driver?.is_available === false;
  const warningKey = JSON.stringify([start, end, driverId, unavailable, conflicts.map(other => [other.id, other.scheduled_start, other.scheduled_end])]);
  const warn = unavailable || conflicts.length > 0;
  const canSave = changed && !error && (!warn || acknowledged === warningKey) && !save.isPending;

  function submit() {
    if (!canSave || !start) return;
    const change: PlanChange = {
      scheduled_start: start, scheduled_end: end,
      ...(changingDriver ? { assigned_driver_id: driverId } : {}),
    };
    if (demo) {
      demo.save(change);
      toast.success('Exempeluppdraget flyttat');
      onClose();
    } else {
      save.mutate({ job, change, driverName }, { onSuccess: onClose });
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !save.isPending) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ändra tid</DialogTitle>
          <DialogDescription className="break-words">{job.title} · {formatPlan(job)}</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={event => { event.preventDefault(); submit(); }}>
          <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-2">
            <div className="min-w-0 space-y-1 text-sm">
              <label htmlFor="plan-start-date">Startdatum</label>
              <SwedishDateInput id="plan-start-date" type="date" value={date} onValueChange={setDate} required />
            </div>
            <div className="min-w-0 space-y-1 text-sm">
              <label htmlFor="plan-start-time">Starttid</label>
              <SwedishDateInput id="plan-start-time" type="time" value={time} onValueChange={setTime} required />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={withEnd} onChange={event => setWithEnd(event.target.checked)} />
            Ange sluttid
          </label>
          {withEnd && <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-2">
            <div className="min-w-0 space-y-1 text-sm">
              <label htmlFor="plan-end-date">Slutdatum</label>
              <SwedishDateInput id="plan-end-date" type="date" value={endFields.date} onValueChange={value => setManualEnd({ ...endFields, date: value })} required />
            </div>
            <div className="min-w-0 space-y-1 text-sm">
              <label htmlFor="plan-end-time">Sluttid</label>
              <SwedishDateInput id="plan-end-time" type="time" value={endFields.time} onValueChange={value => setManualEnd({ ...endFields, time: value })} required />
            </div>
          </div>}
          <p className="text-xs text-muted-foreground">Alla tider visas i svensk tid.{withEnd && shifted && !manualEnd && ' Sluttiden följer starten tills du ändrar den.'}</p>
          {driverId && <p className="text-sm">{changingDriver ? `Byt förare från ${job.driver?.full_name ?? 'ej tilldelad'} till ${driverName}.` : `Förare: ${driverName ?? 'Tilldelad'}.`}
            {!demo && ' Vi försöker avisera föraren när du sparar.'}
            {!demo && changingDriver && job.assigned_driver_id && ' Meddela själv den tidigare föraren.'}
          </p>}
          {demo && <p className="text-sm">Du provar med exempeldata. Ingen avisering skickas.</p>}
          {!demo && driverId && assignments.isError && <p role="alert" className="text-sm">Kunde inte kontrollera tidsöverlapp.</p>}
          {warn && <div className="space-y-2 rounded-md border border-warning p-3 text-sm">
            {unavailable && <p>{driverName} är markerad som ej tillgänglig.</p>}
            {conflicts.length > 0 && <p>Överlappar {conflicts.map(other => other.title).join(', ')}.</p>}
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={acknowledged === warningKey} onChange={event => setAcknowledged(event.target.checked ? warningKey : '')} />
              Jag har kontrollerat planeringen och vill spara ändå.
            </label>
          </div>}
          {(error || save.error) && <p role="alert" className="text-sm text-destructive">{error || save.error?.message}</p>}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" disabled={save.isPending} onClick={onClose}>Avbryt</Button>
            <Button type="submit" disabled={!canSave}>{save.isPending ? 'Sparar…' : changingDriver ? 'Spara och byt förare' : 'Spara tid'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
