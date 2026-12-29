import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Coins, Container as ContainerIcon, Plus, QrCode } from 'lucide-react';
import { toast } from 'sonner';
import { AdminLayout } from '@/components/AdminLayout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AddContainersDialog } from '@/features/containers/AddContainersDialog';
import { ContainerList } from '@/features/containers/ContainerList';
import { filterContainers } from '@/features/containers/container';
import { useContainers } from '@/features/containers/use-containers';
import { useSettings } from '@/hooks/useData';

export default function AdminContainers() {
  const { data, isLoading, isError, refetch } = useContainers();
  const { data: settings } = useSettings();
  const [adding, setAdding] = useState(false);
  const print = async () => {
    try { (await import('@/features/containers/container-labels')).downloadContainerLabels(filterContainers(data ?? [], '', 'all'), settings?.company_name ?? ''); }
    catch { toast.error('Etiketterna kunde inte skapas. Försök igen.'); }
  };
  return (
    <AdminLayout title="Containrar" description="Var varje container står och vad som har hänt med den">
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setAdding(true)}><Plus className="mr-2 h-4 w-4" />Lägg till containrar</Button>
          {!!data?.length && <Button asChild variant="outline"><Link to="/admin/containers/hyra"><Coins className="mr-2 h-4 w-4" />Hyra och priser</Link></Button>}
          {!!data?.length && <Button variant="outline" onClick={() => void print()}><QrCode className="mr-2 h-4 w-4" />Skriv ut QR-etiketter</Button>}
        </div>
        {isLoading ? <div role="status" className="space-y-3"><span className="sr-only">Hämtar containrarna…</span>{[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div>
          : isError && !data ? <div role="alert" className="space-y-3"><p>Containrarna kunde inte hämtas.</p><Button variant="outline" onClick={() => void refetch()}>Försök igen</Button></div>
          : data?.length ? <ContainerList containers={data} role="admin" />
          : <div className="rounded-2xl border bg-card p-8 text-center"><ContainerIcon aria-hidden="true" className="mx-auto mb-4 h-8 w-8 text-muted-foreground" /><h2 className="text-lg font-semibold">Inga containrar än</h2><p className="mx-auto mt-2 max-w-md text-muted-foreground">Fyll i en nummerserie, så läggs alla till på en gång. Skriv sedan ut QR-etiketter och sätt dem på containrarna.</p></div>}
      </div>
      <AddContainersDialog open={adding} onOpenChange={setAdding} />
    </AdminLayout>
  );
}
