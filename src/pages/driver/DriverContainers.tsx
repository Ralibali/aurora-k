import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ContainerList } from '@/features/containers/ContainerList';
import { useContainers } from '@/features/containers/use-containers';

export default function DriverContainers() {
  const { data, isLoading, isError, refetch } = useContainers();
  return (
    <div className="driver-page space-y-5">
      <header className="driver-page-heading"><h1>Containrar</h1><p>Skanna QR-koden med mobilens kamera, eller sök här.</p></header>
      {isLoading ? <div role="status" className="space-y-3"><span className="sr-only">Hämtar containrarna…</span><Skeleton className="h-12 w-full" /><Skeleton className="h-40 w-full" /></div>
        : isError && !data ? <div role="alert" className="driver-form-error"><p>Containrarna kunde inte hämtas.</p><Button variant="outline" className="mt-4" onClick={() => void refetch()}>Försök igen</Button></div>
        : data?.length ? <ContainerList containers={data} role="driver" /> : <p>Kontoret har inte lagt in några containrar än.</p>}
    </div>
  );
}
