import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ContainerDetails } from '@/features/containers/ContainerDetails';
import type { ReportAction } from '@/features/containers/container';
import { useContainer } from '@/features/containers/use-containers';
import { driverAssignmentPath } from '@/features/driver/assignment-flow';
import { useAssignment } from '@/hooks/useData';

export default function DriverContainerDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const jobId = params.get('uppdrag') ?? undefined;
  const step = params.get('steg');
  const { data: container, isLoading, isError, refetch } = useContainer(id);
  const job = useAssignment(jobId);
  const waiting = isLoading || (!!jobId && job.isLoading);
  const action: ReportAction | null = step === 'delivered' || step === 'picked_up' ? step : null;
  const start = action ? { action, form: job.data ? { customer: job.data.customer?.name ?? '', address: job.data.delivery_address || job.data.address || '' } : undefined } : undefined;
  return (
    <div className="driver-detail">
      <header className="driver-detail-header"><div className="flex items-center gap-3">
        <Link to={jobId ? driverAssignmentPath(jobId) : '/driver/containers'} aria-label={jobId ? 'Tillbaka till uppdraget' : 'Tillbaka till containrarna'} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border bg-card"><ArrowLeft className="h-5 w-5" /></Link>
        <h1 className="min-w-0 flex-1 break-words text-lg font-medium">{container?.number ?? 'Container'}</h1>
      </div></header>
      <div className="driver-page">
        {waiting ? <div role="status"><span className="sr-only">Hämtar containern…</span><Skeleton className="h-64 w-full" /></div>
          : isError && !container ? <div role="alert" className="driver-form-error"><p>Containern kunde inte hämtas.</p><Button variant="outline" className="mt-4" onClick={() => void refetch()}>Försök igen</Button></div>
          : container ? <ContainerDetails container={container} start={start} />
          : <p>Containern finns inte i ert register.</p>}
      </div>
    </div>
  );
}
