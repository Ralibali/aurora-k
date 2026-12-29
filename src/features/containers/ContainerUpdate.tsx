import { useId, useMemo, useRef, useState } from 'react';
import { Crosshair, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  actionLabel, currentForm, emptyMovementForm, movementError, nextActions,
  type Container, type MovementForm, type ReportAction,
} from './container';
import { useContainers, useReportMovement } from './use-containers';

type Props = {
  container: Container;
  /** The step and the customer from the driver's job. */
  start?: { action: ReportAction; form?: Partial<MovementForm> };
  onSaved?: () => void;
  /** Names from the customer register, so that the rent finds the right customer. */
  customerNames?: string[];
};

export function ContainerUpdate({ container, start, onSaved, customerNames }: Props) {
  const id = useId();
  const report = useReportMovement();
  const { data: all } = useContainers();
  const actions = nextActions(container.status);
  const formFor = (action: ReportAction): MovementForm => action === 'updated' ? currentForm(container)
    : { ...emptyMovementForm, ...(action === 'delivered' ? start?.form : {}) };
  const first = start && actions.includes(start.action) ? start.action : null;
  const [action, setAction] = useState<ReportAction | null>(first);
  const [form, setForm] = useState<MovementForm>(first ? formFor(first) : emptyMovementForm);
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  // The same content keeps the same key, so a repeated send is saved once.
  const operation = useRef<{ id: string; content: string } | null>(null);
  const customers = useMemo(() => [...new Set([...(customerNames ?? []), ...(all ?? []).map(c => c.customer_name).filter(Boolean)])].sort((a, b) => a.localeCompare(b, 'sv')), [all, customerNames]);

  const set = (patch: Partial<MovementForm>) => { setForm(value => ({ ...value, ...patch })); setError(''); };
  const choose = (next: ReportAction) => { setAction(next); setForm(formFor(next)); setError(''); };

  const locate = () => {
    if (!('geolocation' in navigator)) { setError('Mobilen kan inte dela sin position. Skriv adressen i stället.'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { set({ lat: coords.latitude, lng: coords.longitude }); setLocating(false); },
      () => { setError('Positionen gick inte att läsa. Tillåt plats i mobilen eller skriv adressen.'); setLocating(false); },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 10_000 },
    );
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!action || report.isPending) return;
    const problem = movementError(action, container.status, form);
    if (problem) { setError(problem); return; }
    const content = JSON.stringify([container.id, action, form]);
    if (operation.current?.content !== content) operation.current = { id: crypto.randomUUID(), content };
    try {
      await report.mutateAsync({ operationId: operation.current.id, containerId: container.id, action, form });
      operation.current = null;
      setAction(null);
      onSaved?.();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Ändringen sparades inte. Försök igen.'); }
  };

  if (container.archived_at) return <p className="text-sm text-muted-foreground">Containern är borttagen ur registret och kan inte uppdateras.</p>;
  if (!action) return (
    <div className="grid gap-2 sm:grid-cols-2">
      {actions.map((item, index) => (
        <Button key={item} type="button" variant={index === 0 ? 'default' : 'outline'} onClick={() => choose(item)}
          className={`h-14 text-base ${index === 0 ? 'sm:col-span-2' : ''}`}>{actionLabel(item, container.status)}</Button>
      ))}
    </div>
  );

  const withCustomer = action === 'delivered' || (action === 'updated' && container.status !== 'depot' && container.status !== 'out_of_service');
  const withPlace = action !== 'picked_up' && !(action === 'updated' && container.status === 'on_truck');
  return (
    <form onSubmit={save} className="space-y-4" aria-label={actionLabel(action, container.status)} noValidate>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{actionLabel(action, container.status)}</h2>
        <Button type="button" variant="ghost" size="icon" className="h-11 w-11" aria-label="Avbryt" disabled={report.isPending} onClick={() => { setAction(null); setError(''); }}><X className="h-5 w-5" /></Button>
      </div>
      {withCustomer && <>
        <div className="space-y-2"><Label htmlFor={`${id}-customer`}>Kund</Label><Input id={`${id}-customer`} className="h-12 text-base" list={`${id}-customers`} maxLength={200} value={form.customer} onChange={e => set({ customer: e.target.value })} /><datalist id={`${id}-customers`}>{customers.map(name => <option key={name} value={name} />)}</datalist></div>
        <div className="space-y-2"><Label htmlFor={`${id}-project`}>Projektnummer</Label><Input id={`${id}-project`} className="h-12 text-base" maxLength={100} value={form.project} onChange={e => set({ project: e.target.value })} /></div>
      </>}
      {withPlace && <div className="space-y-2">
        <Label htmlFor={`${id}-address`}>{action === 'returned' || container.status === 'depot' && action === 'updated' ? 'Plats på gården (valfritt)' : action === 'out_of_service' ? 'Var står den? (valfritt)' : 'Adress eller plats'}</Label>
        <Input id={`${id}-address`} className="h-12 text-base" maxLength={300} value={form.address} onChange={e => set({ address: e.target.value })} />
        {(action === 'delivered' || action === 'updated') && (form.lat !== null
          ? <p role="status" className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-success/10 px-3 text-sm text-success">Positionen är med<Button type="button" variant="ghost" size="sm" className="h-11" onClick={() => set({ lat: null, lng: null })}>Ta bort</Button></p>
          : <Button type="button" variant="outline" className="h-12 w-full" disabled={locating} onClick={locate}><Crosshair className="mr-2 h-4 w-4" />{locating ? 'Läser positionen…' : 'Använd min position'}</Button>)}
      </div>}
      <div className="space-y-2"><Label htmlFor={`${id}-note`}>{action === 'out_of_service' ? 'Orsak' : 'Anteckning (valfritt)'}</Label><Textarea id={`${id}-note`} className="text-base" rows={3} maxLength={2000} value={form.note} onChange={e => set({ note: e.target.value })} /></div>
      {error && <p role="alert" className="rounded-xl border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      <Button type="submit" className="h-14 w-full text-base" disabled={report.isPending || locating}>{report.isPending ? 'Sparar…' : 'Spara'}</Button>
    </form>
  );
}
