import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, QrCode } from 'lucide-react';
import { toast } from 'sonner';
import { AdminLayout } from '@/components/AdminLayout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ContainerDetails } from '@/features/containers/ContainerDetails';
import { EditContainerDialog } from '@/features/containers/EditContainerDialog';
import { useContainer } from '@/features/containers/use-containers';
import { useCustomers, useSettings } from '@/hooks/useData';

export default function AdminContainerDetail() {
  const { id } = useParams();
  const { data: container, isLoading, isError, refetch } = useContainer(id);
  const { data: settings } = useSettings();
  const { data: customers } = useCustomers();
  const customerNames = useMemo(() => customers?.map(customer => customer.name), [customers]);
  const [editing, setEditing] = useState(false);
  const print = async () => {
    if (!container) return;
    try { (await import('@/features/containers/container-labels')).downloadContainerLabels([container], settings?.company_name ?? ''); }
    catch { toast.error('Etiketten kunde inte skapas. Försök igen.'); }
  };
  return (
    <AdminLayout title={container?.number ?? 'Container'}>
      <div className="max-w-3xl space-y-5">
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="ghost"><Link to="/admin/containers"><ArrowLeft className="mr-2 h-4 w-4" />Alla containrar</Link></Button>
          {container && <><Button variant="outline" onClick={() => setEditing(true)}><Pencil className="mr-2 h-4 w-4" />Ändra</Button><Button variant="outline" onClick={() => void print()}><QrCode className="mr-2 h-4 w-4" />QR-etikett</Button></>}
        </div>
        {isLoading ? <div role="status"><span className="sr-only">Hämtar containern…</span><Skeleton className="h-64 w-full" /></div>
          : isError && !container ? <div role="alert" className="space-y-3"><p>Containern kunde inte hämtas.</p><Button variant="outline" onClick={() => void refetch()}>Försök igen</Button></div>
          : container ? <ContainerDetails container={container} customerNames={customerNames} />
          : <p>Containern finns inte i ert register.</p>}
      </div>
      {editing && container && <EditContainerDialog container={container} onClose={() => setEditing(false)} />}
    </AdminLayout>
  );
}
