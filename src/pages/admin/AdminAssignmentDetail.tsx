import { ConfirmMissingStop } from '@/features/reports/ConfirmMissingStop';
import { CustomerStatusLink } from '@/components/admin/CustomerStatusLink';
import { RescheduleDialog } from '@/features/dispatch/RescheduleDialog';
import { canReschedule, formatPlan, type PlannedJob } from '@/features/dispatch/reschedule';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import AssignmentDeviations from '@/components/AssignmentDeviations';
import { useState } from 'react';
import { Navigate, useParams, useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/AdminLayout';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge } from '@/components/StatusBadge';
import { PriorityBadge } from '@/components/PriorityBadge';
import { useAssignment, useUpdateAssignment, useDeleteAssignment, useDrivers, useAssignmentLogs, useCreateAssignmentLog } from '@/hooks/useData';
import { useAuth } from '@/hooks/useAuth';
import { sendDriverAssignmentPush } from '@/lib/driver-notifications';
import { formatSwedishDateTime, calculateDuration } from '@/lib/format';
import { Trash2, Copy, History, MapPin, Calendar, Clock, User, FileText, AlertTriangle, CheckCircle2, MessageSquare, Navigation, Receipt } from 'lucide-react';
import { toast } from 'sonner';
import { AssignmentMailActions } from '@/features/assignment-mail/AssignmentMailActions';
import { Skeleton } from '@/components/ui/skeleton';
import { ShipmentSummary } from '@/features/shipment/ShipmentSummary';
import { AssignmentShipmentEditor } from '@/features/shipment/AssignmentShipmentEditor';
import { hasShipmentDetails, shipmentFromRow } from '@/features/shipment/shipment';
import { AdminWaitingTimes } from '@/features/waiting-time/AdminWaitingTimes';
import { TransportDocumentButton } from '@/features/transport-document/TransportDocumentButton';

const ACTION_LABELS: Record<string, string> = {
  driver_changed: 'Förare ändrad',
  schedule_changed: 'Planering ändrad',
  status_changed: 'Status ändrad',
  stop_confirmed: 'Stopptid bekräftad',
  comment_updated: 'Kommentar uppdaterad',
  created: 'Uppdrag skapat',
  deviation_reported: 'Avvikelse rapporterad',
  deviation_resolved: 'Avvikelse åtgärdad',
  shipment_updated: 'Godsuppgifter ändrade',
  waiting_started: 'Väntetid startad',
  waiting_stopped: 'Väntetid avslutad',
  waiting_recorded: 'Väntetid registrerad',
  waiting_adjusted: 'Väntetid justerad',
};

function openMaps(address: string) {
  const encoded = encodeURIComponent(address);
  window.open(`https://www.google.com/maps/search/?api=1&query=${encoded}`, '_blank');
}

function TimelineStep({ label, time, completed, isLast }: { label: string; time?: string; completed: boolean; isLast?: boolean }) {
  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center">
        <div className={`w-3 h-3 rounded-full border-2 shrink-0 ${completed ? 'bg-primary border-primary' : 'bg-white border-slate-300'}`} />
        {!isLast && <div className={`w-0.5 flex-1 min-h-[24px] ${completed ? 'bg-primary' : 'bg-border'}`} />}
      </div>
      <div className="pb-4">
        <p className={`text-sm ${completed ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>{label}</p>
        {time && <p className="text-xs text-muted-foreground font-mono mt-0.5">{time}</p>}
      </div>
    </div>
  );
}

function InfoItem({ label, value, icon: Icon, action }: { label: string; value: React.ReactNode; icon?: typeof MapPin; action?: React.ReactNode }) {
  return (
    <div className="py-3 border-b border-border last:border-0">
      <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">{label}</p>
      <div className="flex items-center gap-2 text-sm text-foreground">
        {Icon && <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />}
        <span className="min-w-0 flex-1">{value}</span>
        {action}
      </div>
    </div>
  );
}

function getDriverEventFlags(comment?: string | null) {
  const text = comment || '';
  return {
    onWay: text.includes('På väg till uppdraget'),
    arrived: text.includes('Framme på plats'),
    working: text.includes('Lastning/lossning pågår'),
    deviation: text.includes('AVVIKELSE'),
  };
}

export default function AdminAssignmentDetail() {
  const { id = '' } = useParams();
  // A six-character display number may match several assignments. Never
  // silently open the first one or send a partial UUID to the detail API.
  if (/^[a-f0-9]{6}$/i.test(id)) return <Navigate replace to={`/admin/assignments?date=all&q=${id}`} />;
  return <AssignmentDetails key={id} id={id} />;
}

function AssignmentDetails({ id }: { id: string }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: assignment, isLoading, error, refetch, isFetching } = useAssignment(id);
  const { data: drivers } = useDrivers();
  const { data: logs } = useAssignmentLogs(id);
  const updateAssignment = useUpdateAssignment();
  const deleteAssignment = useDeleteAssignment();
  const createLog = useCreateAssignmentLog();
  const [comment, setComment] = useState<string | null>(null);
  const [costInput, setCostInput] = useState<string | null>(null);
  const [editing, setEditing] = useState<PlannedJob | null>(null);
  const handleClose = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/admin/assignments', { replace: true });
  };

  if (isLoading) {
    return (
      <AdminLayout title="Uppdragsdetaljer">
        <div className="max-w-2xl space-y-4"><Skeleton className="h-8 w-32" /><Skeleton className="h-64 w-full" /></div>
      </AdminLayout>
    );
  }

  if (!assignment) {
    const code = error && 'code' in error ? error.code : null;
    const failed = error && code !== 'PGRST116' && code !== '22P02';
    return <AdminLayout title="Uppdrag">
      <div className="space-y-3 py-12 text-center">
        <p role="alert">{failed ? 'Uppdraget kunde inte hämtas.' : 'Uppdraget hittades inte eller är inte tillgängligt för dig.'}</p>
        {failed && <Button variant="outline" disabled={isFetching} onClick={() => void refetch()}>Försök igen</Button>}
        <Button variant="link" onClick={() => navigate('/admin/assignments', { replace: true })}>Visa alla uppdrag</Button>
      </div>
    </AdminLayout>;
  }

  const currentComment = comment !== null ? comment : (assignment.admin_comment || '');
  const flags = getDriverEventFlags(assignment.driver_comment);
  const canInvoice = assignment.status === 'completed' && !assignment.invoiced && assignment.customer_id;
  const shipment = shipmentFromRow(assignment);

  const handleDriverChange = (driverId: string) => {
    const oldDriver = assignment.driver?.full_name || 'Ingen';
    const newDriver = (drivers ?? []).find(d => d.id === driverId)?.full_name || 'Okänd';
    updateAssignment.mutate({ id: assignment.id, assigned_driver_id: driverId }, {
      onSuccess: () => {
        if (user) createLog.mutate({ assignment_id: assignment.id, user_id: user.id, action: 'driver_changed', old_value: oldDriver, new_value: newDriver });
        if (driverId && driverId !== assignment.assigned_driver_id) {
          sendDriverAssignmentPush(driverId, 'Uppdrag tilldelat dig', assignment.title, assignment.id);
        }
      },
    });
  };

  const handleSaveComment = () => {
    const oldComment = assignment.admin_comment || '(tom)';
    updateAssignment.mutate({ id: assignment.id, admin_comment: currentComment || null }, {
      onSuccess: () => {
        if (user) createLog.mutate({ assignment_id: assignment.id, user_id: user.id, action: 'comment_updated', old_value: oldComment, new_value: currentComment || '(tom)' });
      },
    });
  };

  const handleStatusChange = (status: string) => {
    updateAssignment.mutate({ id: assignment.id, status }, {
      onSuccess: () => {
        if (user) createLog.mutate({ assignment_id: assignment.id, user_id: user.id, action: 'status_changed', old_value: assignment.status, new_value: status });
        if (status === 'cancelled' && assignment.assigned_driver_id) {
          sendDriverAssignmentPush(assignment.assigned_driver_id, 'Uppdrag avbokat', assignment.title, assignment.id);
        }
      },
    });
  };

  const timelineSteps = [
    { label: 'Skapad', time: formatSwedishDateTime(assignment.created_at), completed: true },
    { label: 'Tilldelad', time: assignment.assigned_driver_id ? 'Tilldelad till ' + (assignment.driver?.full_name ?? '') : undefined, completed: !!assignment.assigned_driver_id },
    { label: 'Startad', time: assignment.actual_start ? formatSwedishDateTime(assignment.actual_start) : undefined, completed: !!assignment.actual_start },
    { label: 'Levererad', time: assignment.actual_stop ? formatSwedishDateTime(assignment.actual_stop) : undefined, completed: !!assignment.actual_stop },
  ];

  return (
    <AdminLayout title="Uppdragsdetaljer">
      <Sheet open onOpenChange={open => {if (!open) handleClose();}}><SheetContent className="admin-panel">
        <SheetTitle className="pr-8">{assignment.title}</SheetTitle><SheetDescription className="mt-2">{assignment.customer?.name || 'Ingen kund'} · <span title={assignment.id}>#{assignment.id.slice(-6).toUpperCase()}</span></SheetDescription>
        <div className="mt-5 flex flex-wrap gap-2">
          {canReschedule(assignment) && <Button variant="outline" disabled={updateAssignment.isPending} onClick={() => setEditing(assignment)}>Ändra tid</Button>}
          <Button variant="outline" onClick={() => document.getElementById('change-driver')?.focus()}>Byt förare</Button>{assignment.status !== 'completed' && assignment.status !== 'cancelled' && <Button disabled={updateAssignment.isPending} onClick={() => handleStatusChange('completed')}>Markera klar</Button>}</div>
        <div className="pt-6 space-y-6">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="sr-only">Status </span><StatusBadge status={assignment.status} />{' '}
            <span className="text-muted-foreground">Prioritet</span>{' '}<PriorityBadge priority={assignment.priority} />
          </div>
          <div className="bg-secondary/30 rounded-lg px-4">
            <InfoItem label="Kund" value={assignment.customer?.name || 'Ej angiven'} icon={FileText} />
            <InfoItem label="Från → Till" value={[assignment.pickup_address, assignment.delivery_address].filter(Boolean).join(' → ') || assignment.address} icon={MapPin} action={<Button size="sm" variant="ghost" aria-label="Öppna adressen i Google Maps" onClick={() => openMaps(assignment.address)}><Navigation className="h-4 w-4" /></Button>} />
            <InfoItem label="Schemalagd tid" value={<span className="font-mono">{formatPlan(assignment)}</span>} icon={Calendar} />
            {assignment.actual_start && <InfoItem label="Faktisk start" value={<span className="font-mono">{formatSwedishDateTime(assignment.actual_start)}</span>} icon={Clock} />}
            {assignment.actual_stop && <InfoItem label="Faktiskt stopp" value={<span className="font-mono">{formatSwedishDateTime(assignment.actual_stop)}</span>} icon={Clock} />}
            {assignment.actual_start && assignment.actual_stop && <InfoItem label="Varaktighet" value={<span className="font-mono">{calculateDuration(assignment.actual_start, assignment.actual_stop)}</span>} icon={CheckCircle2} />}
            {assignment.instructions && <InfoItem label="Instruktioner" value={<span className="whitespace-pre-wrap break-words">{assignment.instructions}</span>} />}
          </div>

          <ConfirmMissingStop job={assignment}
            loggedAt={logs?.find(log => log.action === 'status_changed' && log.new_value === 'completed')?.created_at} />
          {editing && <RescheduleDialog job={editing} driver={drivers?.find(driver => driver.id === editing.assigned_driver_id)} onClose={() => setEditing(null)} />}
          {assignment.tracking_token && assignment.tracking_enabled !== false && <CustomerStatusLink token={assignment.tracking_token} />}
          <ShipmentSummary details={shipment} className="rounded-lg border p-4" />
          {'dangerous_goods' in assignment && <details className="rounded-lg border">
            <summary className="min-h-11 cursor-pointer px-4 py-3 text-sm font-medium">{hasShipmentDetails(shipment) ? 'Ändra gods, referens och kontakter' : 'Lägg till gods, referens och kontakter'}</summary>
            <div className="border-t p-4"><AssignmentShipmentEditor key={assignment.id} assignment={assignment} /></div>
          </details>}

          <div>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-3">Tidslinje</p>
            {timelineSteps.map((step, i) => <TimelineStep key={step.label} label={step.label} time={step.time} completed={step.completed} isLast={i === timelineSteps.length - 1} />)}
          </div>

          <div>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Tilldelad förare</p>
            <div className="flex items-center gap-3">
              {assignment.driver ? (
                <>
                  <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shrink-0"><span className="text-sm font-bold text-primary">{assignment.driver.full_name.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}</span></div>
                  <div className="flex-1"><p className="text-sm font-medium">{assignment.driver.full_name}</p>{assignment.driver.email && <p className="text-xs text-muted-foreground">{assignment.driver.email}</p>}</div>
                </>
              ) : <div className="flex items-center gap-2"><User className="h-5 w-5 text-muted-foreground" /><span className="text-sm text-muted-foreground italic">Ej tilldelad</span></div>}
            </div>
            <Select value={assignment.assigned_driver_id} onValueChange={handleDriverChange}>
              <SelectTrigger id="change-driver" aria-label="Byt förare" className="mt-2 h-9"><SelectValue placeholder="Byt förare..." /></SelectTrigger>
              <SelectContent>{(drivers ?? []).map(d => <SelectItem key={d.id} value={d.id}>{d.full_name}</SelectItem>)}</SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider" htmlFor="assignment-note">Anteckning till förare</Label>
            <Textarea id="assignment-note" value={currentComment} onChange={(e) => setComment(e.target.value)} placeholder="Skriv kommentar till föraren..." />
            <Button size="sm" variant="outline" onClick={handleSaveComment}>Spara kommentar</Button>
          </div>

          <div>
            <Label htmlFor="cost" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Kostnad / fakturabelopp (kr)</Label>
            <div className="flex gap-2 mt-1">
              <Input id="cost" type="number" step="0.01" min="0" className="max-w-[200px]" value={costInput !== null ? costInput : (assignment.cost != null ? String(assignment.cost) : '')} onChange={e => setCostInput(e.target.value)} placeholder="Valfritt" />
              <Button size="sm" variant="outline" disabled={costInput === null || updateAssignment.isPending} onClick={() => {
                if (costInput === null) return;
                const value = costInput.trim() ? Number(costInput) : null;
                if (value !== null && (!Number.isFinite(value) || value < 0)) return toast.error('Ange ett giltigt belopp som är minst 0 kr.');
                updateAssignment.mutate({ id: assignment.id, cost: value }, { onSuccess: () => setCostInput(null) });
              }}>{updateAssignment.isPending ? 'Sparar…' : 'Spara'}</Button>
            </div>
          </div>

          <div className="flex gap-2 flex-wrap border-t border-border pt-4">
            {canInvoice && <Button size="sm" onClick={() => navigate('/admin/invoices/new', { state: { customerId: assignment.customer_id, assignmentIds: [assignment.id], startAtStep: 3 } })}><Receipt className="h-4 w-4 mr-1" /> Skapa faktura</Button>}
            <Button variant="outline" size="sm" onClick={() => navigate('/admin/assignments/new', { state: { copy: assignment } })}><Copy className="h-4 w-4 mr-1" /> Kopiera</Button>
            <TransportDocumentButton assignments={[assignment]} />
            <AssignmentMailActions key={assignment.id} assignmentId={assignment.id} customerEmail={assignment.customer?.email} />
            <Button variant="destructive" size="sm" onClick={() => deleteAssignment.mutate(assignment.id, { onSuccess: () => navigate('/admin/assignments') })}><Trash2 className="h-4 w-4 mr-1" /> Ta bort</Button>
          </div>
          <AssignmentDeviations assignmentId={assignment.id} canResolve legacyComment={assignment.driver_comment} />
          <AdminWaitingTimes key={`waiting-${assignment.id}`} assignmentId={assignment.id} customer={assignment.customer} invoiced={assignment.invoiced} cancelled={assignment.status === 'cancelled'} />
          {flags.deviation && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">Avvikelse rapporterad</p>
                  <p className="mt-1 text-sm">Kontrollera förarkommentaren och kontakta förare eller kund vid behov.</p>
                </div>
              </div>
            </div>
          )}

          {canInvoice && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold">Klart för fakturering</p>
                  <p className="mt-1 text-sm text-emerald-800">Uppdraget är slutfört och kan göras om till faktura direkt.</p>
                </div>
                <Button onClick={() => navigate('/admin/invoices/new', { state: { customerId: assignment.customer_id, assignmentIds: [assignment.id], startAtStep: 3 } })}>
                  <Receipt className="mr-2 h-4 w-4" /> Skapa faktura
                </Button>
              </div>
            </div>
          )}

<details><summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">Fler uppgifter och leveranskrav</summary><div className="space-y-6 pt-4">          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">Status</p><div className="mt-2"><StatusBadge status={assignment.status} /></div></div>
            <div className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">Prioritet</p><div className="mt-2"><PriorityBadge priority={assignment.priority} /></div></div>
            <div className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">Förare</p><p className="mt-2 truncate text-sm font-semibold">{assignment.driver?.full_name || 'Ej tilldelad'}</p></div>
            <div className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">Fakturering</p><p className="mt-2 text-sm font-semibold">{assignment.invoiced ? 'Fakturerad' : 'Ej fakturerad'}</p></div>
          </div>

          <div className="rounded-xl border p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="font-semibold">Transportledning</p>
              <Select value={assignment.status} onValueChange={handleStatusChange}>
                <SelectTrigger aria-label="Ändra uppdragsstatus" className="w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Planerad</SelectItem>
                  <SelectItem value="active">Pågår</SelectItem>
                  <SelectItem value="completed">Klar</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              <div className={`rounded-lg border p-3 text-sm ${flags.onWay ? 'border-green-300 bg-green-50 text-green-800' : 'text-muted-foreground'}`}>På väg</div>
              <div className={`rounded-lg border p-3 text-sm ${flags.arrived ? 'border-green-300 bg-green-50 text-green-800' : 'text-muted-foreground'}`}>Framme</div>
              <div className={`rounded-lg border p-3 text-sm ${flags.working ? 'border-green-300 bg-green-50 text-green-800' : 'text-muted-foreground'}`}>Arbete pågår</div>
              <div className={`rounded-lg border p-3 text-sm ${flags.deviation ? 'border-amber-300 bg-amber-50 text-amber-800' : 'text-muted-foreground'}`}>Avvikelse</div>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Krav vid leverans</p>
            <div className="flex items-center justify-between"><Label htmlFor="req-sig" className="text-sm">Kräv mottagarsignatur</Label><Switch id="req-sig" checked={assignment.require_signature} onCheckedChange={(checked) => updateAssignment.mutate({ id: assignment.id, require_signature: checked })} /></div>
            <div className="flex items-center justify-between"><Label htmlFor="req-photo" className="text-sm">Kräv fraktsedelsfoto</Label><Switch id="req-photo" checked={assignment.require_photo} onCheckedChange={(checked) => updateAssignment.mutate({ id: assignment.id, require_photo: checked })} /></div>
          </div>

          {assignment.signature_url && <div><p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Mottagarens signatur</p><img src={assignment.signature_url} alt="Signatur" className="w-full max-w-xs rounded-lg border bg-white p-2" /></div>}
          {assignment.consignment_photo_url && <div><p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Fraktsedel</p><img src={assignment.consignment_photo_url} alt="Fraktsedel" className="w-full max-w-xs rounded-lg border" /></div>}

          {assignment.driver_comment && <div className="bg-secondary rounded-lg p-3"><p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1"><MessageSquare className="h-3 w-3" /> Förarkommentar / statuslogg</p><p className="text-sm whitespace-pre-wrap">{assignment.driver_comment}</p></div>}

          <div>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5"><History className="h-3.5 w-3.5" /> Ändringshistorik</p>
            {(!logs || logs.length === 0) ? <p className="text-sm text-muted-foreground">Ingen historik ännu</p> : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto">{logs.map(log => <div key={log.id} className="flex gap-3 text-sm"><div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" /><div className="min-w-0"><p className="font-medium text-foreground">{ACTION_LABELS[log.action] || log.action}</p>{(log.action === 'Hämtning bekräftad' || log.action === 'stop_confirmed') && <p className="break-words text-xs text-muted-foreground">{log.new_value}</p>}{log.old_value && log.new_value && <p className="text-muted-foreground text-xs">{log.old_value} → {log.new_value}</p>}<p className="text-xs text-muted-foreground/70 font-mono mt-0.5">{formatSwedishDateTime(log.created_at)}</p></div></div>)}</div>
            )}
          </div>

</div></details>
        </div>
      </SheetContent></Sheet>
    </AdminLayout>
  );
}
