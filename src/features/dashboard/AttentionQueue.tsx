import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import type { AttentionItem } from '@/features/dashboard/attention-items';

export function AttentionQueue({ items, loading = false, incomplete = false }: { items: AttentionItem[]; loading?: boolean; incomplete?: boolean }) {
  return (
    <section className="admin-attention-section admin-dashboard-card overflow-hidden" aria-labelledby="attention-heading" aria-busy={loading}>
      <h2 id="attention-heading" className="admin-attention-heading border-b px-4 py-4 text-sm font-semibold">Behöver dig nu</h2>
      {loading ? <div className="p-4"><Skeleton className="h-24" /></div> : (
        <div className="admin-attention">
          {items.length ? items.map(item => (
            <Link key={item.id} to={item.href} className="admin-attention-row">
              <span className={`admin-attention-indicator ${item.tone === 'red' ? 'text-destructive' : item.tone === 'green' ? 'text-success' : 'text-warning'}`}>{item.tone === 'green' ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}</span>
              <div className="min-w-0 flex-1"><p className="text-sm font-medium">{item.title}</p><p className="mt-1 text-xs text-muted-foreground">{item.description}</p></div>
              <span className="admin-attention-count">{item.count}</span><ArrowRight aria-label={item.action} className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            </Link>
          )) : (
            <div className="admin-attention-row">
              {incomplete ? <AlertTriangle className="h-5 w-5 shrink-0 text-warning" /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />}
              <p className="text-sm">{incomplete ? 'Alla uppgifter kunde inte hämtas. Prova att uppdatera.' : 'Inget väntar på dig just nu.'}</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
