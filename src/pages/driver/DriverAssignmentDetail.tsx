import AssignmentDeviations from '@/components/AssignmentDeviations';
import { DriverJobContainers } from '@/features/containers/DriverJobContainers';
import { DriverVehicleCheck } from '@/features/vehicle-checks/DriverVehicleCheck';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useAssignment, useDriverUpdateAssignment } from '@/hooks/useData';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { formatSwedishDateTime, calculateDuration } from '@/lib/format';
import { toast } from 'sonner';
import { driverAssignmentPath } from '@/features/driver/assignment-flow';
import { DriverOrderStops } from '@/features/driver/DriverOrderStops';
import { googleDirectionsUrl } from '@/features/routes/google-route';
import { StatusBadge } from '@/components/StatusBadge';
import DriverExtraWorkCard from '@/features/driver/DriverExtraWorkCard';
import { ShipmentSummary } from '@/features/shipment/ShipmentSummary';
import { shipmentFromRow } from '@/features/shipment/shipment';
import { DriverWaitingTimeCard } from '@/features/waiting-time/DriverWaitingTimeCard';
import { TransportDocumentButton } from '@/features/transport-document/TransportDocumentButton';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  MessageSquare,
  Package,
  Route,
  Send,
  Truck,
  User,
  type LucideIcon,
} from 'lucide-react';

function appendEvent(existing: string | null | undefined, label: string, details?: string) {
  const timestamp = new Date().toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' });
  const row = `[${timestamp}] ${label}${details ? `: ${details}` : ''}`;
  return [existing, row].filter(Boolean).join('\n');
}

function InfoRow({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 border-b py-3 last:border-0">
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted">
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <div className="mt-0.5 text-sm font-medium text-foreground">{children}</div>
      </div>
    </div>
  );
}

export default function DriverAssignmentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { companyId } = useAuth();
  const location = useLocation();
  const { data: assignment, isLoading, isError, refetch } = useAssignment(id);
  const updateAssignment = useDriverUpdateAssignment();
  const [driverComment, setDriverComment] = useState('');
  const [commentError, setCommentError] = useState('');
  useEffect(() => {
    if (id && location.pathname.startsWith('/driver/assignment/')) navigate(`${driverAssignmentPath(id)}${location.search}${location.hash}`, { replace: true });
  }, [id, location.pathname, location.search, location.hash, navigate]);

  useEffect(() => {
    setDriverComment(assignment?.driver_comment ?? '');
  }, [assignment?.driver_comment]);

  if (isLoading) {
    return (
      <div className="driver-page space-y-4" role="status">
        <span className="sr-only">Hämtar uppdraget…</span>
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError && !assignment) return <div className="driver-page"><div role="alert" className="driver-form-error"><h1 className="mb-2 text-lg font-medium">Uppdraget kunde inte hämtas</h1><p>Kontrollera anslutningen och försök igen.</p><Button variant="outline" className="mt-4" onClick={() => void refetch()}>Försök igen</Button></div></div>;
  if (!assignment) return <div className="driver-page"><h1 className="text-xl font-medium">Uppdraget hittades inte</h1><Button variant="outline" className="mt-4" onClick={() => navigate('/driver/assignments')}>Till mina uppdrag</Button></div>;

  const a = assignment;
  const isCompleted = assignment.status === 'completed';
  const isClosed = isCompleted || assignment.status === 'cancelled';

  const saveDriverComment = (nextComment: string, successText: string) => {
    setCommentError('');
    updateAssignment.mutate({ id: assignment.id, driver_comment: nextComment }, {
      onSuccess: () => toast.success(successText),
      onError: () => setCommentError('Kommentaren kunde inte sparas. Texten finns kvar så att du kan försöka igen.'),
    });
  };

  const handleQuickEvent = (label: string) => {
    const next = appendEvent(assignment.driver_comment as string | null, label);
    setDriverComment(next);
    saveDriverComment(next, label);
  };

  const handleSaveComment = () => saveDriverComment(driverComment, 'Kommentar sparad');

  return (
    <div className="driver-detail">
      <header className="driver-detail-header">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => navigate('/driver/assignments')} aria-label="Tillbaka till mina uppdrag" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border bg-card"><ArrowLeft className="h-5 w-5" /></button>
          <div className="min-w-0 flex-1">
            <h1 className="break-words text-lg font-medium leading-snug">{assignment.title}</h1>
            <p className="mt-1 text-xs text-muted-foreground">#{assignment.id.slice(0, 8).toUpperCase()}</p>
          </div>
          <StatusBadge status={assignment.status} />
        </div>
      </header>

      <div className="driver-page space-y-5">
        <Card className="overflow-hidden">
          <CardHeader className="driver-job-head">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-xl font-medium"><Truck className="h-5 w-5" /> Ditt uppdrag</CardTitle>
                <p className="mt-2 text-sm">{formatSwedishDateTime(assignment.scheduled_start)}{assignment.scheduled_end ? ` – ${formatSwedishDateTime(assignment.scheduled_end)}` : ''}</p>
              </div>
              {a.service_type && <Badge className="bg-white/15 text-[var(--ink)] hover:bg-white/15">{a.service_type}</Badge>}
            </div>
          </CardHeader>
          <CardContent className="space-y-4 px-4 py-4">
            <DriverOrderStops key={assignment.id} order={assignment} />
            <InfoRow icon={User} label="Kund">{assignment.customer?.name || 'Ej angiven'}</InfoRow>
            <div className="space-y-2">
              {a.pickup_address?.trim() && a.delivery_address?.trim() && <Button asChild variant="outline" className="h-12 w-full"><a href={googleDirectionsUrl(a)} target="_blank" rel="noopener noreferrer"><Route className="mr-2 h-4 w-4" /> Visa hela rutten</a></Button>}
              <TransportDocumentButton assignments={[assignment]} size="default" className="h-12 w-full" label="Visa fraktsedel (PDF)" />
            </div>
            <ShipmentSummary details={shipmentFromRow(assignment)} variant="driver" className="border-b pb-4" />
            {assignment.instructions && <InfoRow icon={FileText} label="Instruktioner"><span className="whitespace-pre-wrap break-words">{assignment.instructions}</span></InfoRow>}
            {(a.vehicle || a.vehicle_id) && <InfoRow icon={Package} label="Fordon">{[a.vehicle?.name, a.vehicle?.registration_number].filter(Boolean).join(' · ') || a.vehicle_id}</InfoRow>}
            {assignment.actual_start && <InfoRow icon={Clock} label="Startad">{formatSwedishDateTime(assignment.actual_start)}</InfoRow>}
            {assignment.actual_start && assignment.actual_stop && <InfoRow icon={CheckCircle2} label="Varaktighet">{calculateDuration(assignment.actual_start, assignment.actual_stop)}</InfoRow>}
          </CardContent>
        </Card>

        <DriverJobContainers assignment={assignment} />

        <DriverVehicleCheck key={`${assignment.id}:${a.vehicle_id ?? ''}`} assignmentId={assignment.id} vehicleId={a.vehicle_id} vehicleName={[a.vehicle?.name, a.vehicle?.registration_number].filter(Boolean).join(' · ')} canReport={!isClosed} />

        {assignment.admin_comment && (
          <Card className="border-info/30 bg-info/10"><CardContent className="p-4"><p className="text-xs font-semibold uppercase text-info">Meddelande från admin</p><p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{assignment.admin_comment}</p></CardContent></Card>
        )}

        {!isClosed && (
          <Card>
            <CardHeader><CardTitle className="text-base">Snabbstatus till admin</CardTitle></CardHeader>
            <CardContent className="grid gap-2 sm:grid-cols-2">
              <Button variant="outline" onClick={() => handleQuickEvent('På väg till uppdraget')} disabled={updateAssignment.isPending}>Jag är på väg</Button>
              <Button variant="outline" onClick={() => handleQuickEvent('Framme på plats')} disabled={updateAssignment.isPending}>Jag är framme</Button>
              <Button variant="outline" onClick={() => handleQuickEvent('Lastning/lossning pågår')} disabled={updateAssignment.isPending}>Påbörjat arbete</Button>
            </CardContent>
          </Card>
        )}

        <DriverWaitingTimeCard key={`waiting-${assignment.id}`} assignmentId={assignment.id} canStart={!isClosed} />

        <AssignmentDeviations assignmentId={assignment.id} legacyComment={assignment.driver_comment} />

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><MessageSquare className="h-4 w-4" /> Förarkommentar</CardTitle></CardHeader>
          <CardContent className="space-y-3"><Label htmlFor="driver-assignment-comment">Anteckning till transportledningen</Label>{commentError && <p id="driver-comment-error" role="alert" className="driver-form-error">{commentError}</p>}<Textarea id="driver-assignment-comment" rows={6} value={driverComment} onChange={e => setDriverComment(e.target.value)} aria-describedby={commentError ? 'driver-comment-error' : undefined} placeholder="Skriv anteckning, status eller information till admin…" /><Button variant="outline" onClick={handleSaveComment} disabled={updateAssignment.isPending} className="w-full"><Send className="mr-2 h-4 w-4" /> Spara kommentar</Button></CardContent>
        </Card>

        <DriverExtraWorkCard assignmentId={assignment.id} companyId={companyId} customerId={assignment.customer_id} readOnly={isClosed} />

        {isCompleted && (
          <Card className="border-success/30 bg-success/10"><CardContent className="space-y-3 p-5 text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-success" /><p className="text-lg font-bold text-success">Uppdraget är slutfört</p>{assignment.actual_start && assignment.actual_stop && <p className="text-sm text-success">Tid: {calculateDuration(assignment.actual_start, assignment.actual_stop)}</p>}{a.consignment_photo_url && <img src={a.consignment_photo_url} alt="Fraktsedel" className="mx-auto mt-3 max-w-[min(20rem,100%)] rounded-xl border bg-white" />}{a.signature_url && <img src={a.signature_url} alt="Mottagarsignatur" className="mx-auto mt-3 max-w-[min(20rem,100%)] rounded-xl border bg-white p-3" />}</CardContent></Card>
        )}
      </div>
    </div>
  );
}
