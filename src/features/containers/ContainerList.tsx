import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { containerPath, containerSize, daysLabel, filterContainers, placeLabel, statusInfo, statusOrder, type Container, type ContainerStatus } from './container';

export function ContainerList({ containers, role }: { containers: Container[]; role: 'admin' | 'driver' }) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ContainerStatus | 'all'>('all');
  const [longest, setLongest] = useState(false);
  const rows = useMemo(() => {
    const found = filterContainers(containers, search, status);
    return longest ? [...found].sort((a, b) => a.status_since.localeCompare(b.status_since)) : found;
  }, [containers, search, status, longest]);
  const count = (value: ContainerStatus) => containers.filter(c => c.status === value).length;
  const filter = (value: ContainerStatus | 'all', label: string, amount: number) => (
    <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}
      className={`min-h-11 rounded-full border px-4 text-sm font-medium ${status === value ? 'border-primary bg-primary text-primary-foreground' : 'bg-card text-foreground'}`}>
      {label} <span className="tabular-nums opacity-80">{amount}</span>
    </button>
  );
  return (
    <div className="space-y-4">
      <div className="relative"><Search aria-hidden="true" className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input type="search" aria-label="Sök container" placeholder="Nummer, kund, projekt eller adress" value={search} onChange={e => setSearch(e.target.value)} className="h-12 pl-10 text-base" /></div>
      <div role="group" aria-label="Status" className="flex flex-wrap gap-2">{filter('all', 'Alla', containers.length)}{statusOrder.map(value => filter(value, statusInfo[value].label, count(value)))}</div>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <p role="status" className="text-sm text-muted-foreground">Visar {rows.length} av {containers.length}</p>
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-primary" checked={longest} onChange={e => setLongest(e.target.checked)} />Längst tid på samma plats först</label>
      </div>
      {rows.length === 0 ? <p className="rounded-2xl border bg-card p-6 text-center text-muted-foreground">Ingen container matchar.</p>
        : <ul className="divide-y overflow-hidden rounded-2xl border bg-card">{rows.map(c => <li key={c.id}>
          <Link to={containerPath(role, c.id)} className="flex items-center gap-3 p-4 hover:bg-muted/50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
            <span className="grid min-w-0 flex-1 gap-1 md:grid-cols-[9rem_9rem_1fr_1fr_6rem] md:items-center md:gap-4">
              <span className="min-w-0"><strong className="block break-words text-base font-semibold">{c.number}</strong><span className="block break-words text-sm text-muted-foreground">{containerSize(c)}</span></span>
              <span><Badge variant={statusInfo[c.status].badge}>{statusInfo[c.status].label}</Badge></span>
              <span className="min-w-0 break-words text-sm">{placeLabel(c)}</span>
              <span className="min-w-0 break-words text-sm empty:hidden md:empty:block">{[c.customer_name, c.project_number].filter(Boolean).join(' · ')}</span>
              <span className="text-sm text-muted-foreground">{daysLabel(c.status_since)}</span>
            </span>
            <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Link>
        </li>)}</ul>}
    </div>
  );
}
