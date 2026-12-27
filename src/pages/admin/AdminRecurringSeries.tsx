import { useState } from 'react';
import { AdminLayout } from '@/components/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SwedishDateInput } from '@/components/ui/swedish-date-input';
import { isSwedishDate, isSwedishTime } from '@/lib/swedish-date';
import { createManually, legacyConflict } from '@/features/recurring/manual-generation';
import { generationErrorMessage } from '../../../supabase/functions/generate-recurring-assignments/messages';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useCustomers, useDrivers } from '@/hooks/useData';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Play, Trash2, Pencil, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { sv } from 'date-fns/locale';
import type { Database } from '@/integrations/supabase/types';

type Series = Database['public']['Tables']['recurring_assignment_series']['Row'];
type Frequency = 'daily' | 'weekly' | 'monthly';

const WEEKDAYS = [
  { v: 1, l: 'Mån' }, { v: 2, l: 'Tis' }, { v: 3, l: 'Ons' },
  { v: 4, l: 'Tor' }, { v: 5, l: 'Fre' }, { v: 6, l: 'Lör' }, { v: 0, l: 'Sön' },
];

function frequencyLabel(s: Series): string {
  if (s.frequency === 'daily') return 'Varje dag';
  if (s.frequency === 'weekly') {
    const days = (s.weekdays ?? []).map(w => WEEKDAYS.find(d => d.v === w)?.l).filter(Boolean).join(', ');
    return days ? `Vecka: ${days}` : 'Veckovis (inga dagar)';
  }
  if (s.frequency === 'monthly') return `Månad: dag ${s.day_of_month ?? '?'}`;
  return s.frequency;
}

type FormState = {
  id?: string;
  title: string;
  address: string;
  customer_id: string;
  assigned_driver_id: string;
  instructions: string;
  priority: 'low' | 'normal' | 'urgent';
  scheduled_time: string;
  duration_minutes: number;
  frequency: Frequency;
  weekdays: number[];
  day_of_month: number | null;
  start_date: string;
  end_date: string | null;
  active: boolean;
};

const emptyForm = (): FormState => ({
  title: '', address: '', customer_id: '', assigned_driver_id: '',
  instructions: '', priority: 'normal',
  scheduled_time: '08:00', duration_minutes: 60,
  frequency: 'weekly', weekdays: [1, 2, 3, 4, 5], day_of_month: null,
  start_date: new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' }),
  end_date: null, active: true,
});

async function describeFailure(error: unknown, offerManual: () => void) {
  const response = error && typeof error === 'object' && 'context' in error ? error.context : null;
  if (response instanceof Response) {
    if (response.status === 401) return 'Logga in igen för att skapa uppdrag.';
    if (response.status === 403) return 'Endast företagsadministratörer kan skapa återkommande uppdrag.';
    const body = response.bodyUsed ? null : await response.json().catch(() => null);
    if (legacyConflict(response.status, body)) offerManual();
    return generationErrorMessage(body?.error);
  }
  return 'Kunde inte bekräfta om uppdragen skapades. Kontrollera anslutningen och försök igen.';
}

export default function AdminRecurringSeries() {
  const { companyId, role } = useAuth();
  const [manual, setManual] = useState<Series[]>([]);
  const [manualResult, setManualResult] = useState('');
  const qc = useQueryClient();
  const { data: customers } = useCustomers();
  const { data: drivers } = useDrivers();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [generating, setGenerating] = useState(false);

  const [notice, setNotice] = useState('');
  const datesReversed = !!form.end_date && form.end_date < form.start_date;
  const canSave = !!companyId && !!form.title.trim() && !!form.address.trim()
    && !!form.customer_id && !!form.assigned_driver_id && isSwedishTime(form.scheduled_time)
    && isSwedishDate(form.start_date) && (!form.end_date || isSwedishDate(form.end_date)) && !datesReversed
    && Number.isInteger(form.duration_minutes) && form.duration_minutes >= 5
    && (form.frequency !== 'weekly' || form.weekdays.length > 0)
    && (form.frequency !== 'monthly' || (Number.isInteger(form.day_of_month) && form.day_of_month >= 1 && form.day_of_month <= 31));

  const { data: series, isLoading, isError, refetch } = useQuery({
    queryKey: ['recurring-series', companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('recurring_assignment_series')
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const upsert = useMutation({
    mutationFn: async (f: FormState) => {
      if (!companyId) throw new Error('Välj företag först.');
      const payload = {
        company_id: companyId,
        customer_id: f.customer_id,
        assigned_driver_id: f.assigned_driver_id,
        title: f.title.trim(),
        address: f.address.trim(),
        instructions: f.instructions.trim() || null,
        priority: f.priority,
        scheduled_time: f.scheduled_time,
        duration_minutes: f.duration_minutes,
        frequency: f.frequency,
        weekdays: f.frequency === 'weekly' ? f.weekdays : [],
        day_of_month: f.frequency === 'monthly' ? f.day_of_month : null,
        start_date: f.start_date,
        end_date: f.end_date,
        active: f.active,
      };
      if (f.id) {
        const { error } = await supabase.from('recurring_assignment_series').update(payload).eq('company_id', companyId).eq('id', f.id).select('id').single();
        if (error) throw error;
      } else {
        const { error } = await supabase.from('recurring_assignment_series').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(form.id ? 'Serie uppdaterad' : 'Serie skapad');
      qc.invalidateQueries({ queryKey: ['recurring-series'] });
      setDialogOpen(false);
      setForm(emptyForm());
    },
    onError: () => toast.error('Serien kunde inte sparas. Kontrollera uppgifterna och försök igen.'),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('recurring_assignment_series').delete().eq('company_id', companyId).eq('id', id).select('id').single();
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Serie borttagen');
      qc.invalidateQueries({ queryKey: ['recurring-series'] });
    },
    onError: () => toast.error('Serien kunde inte tas bort. Försök igen.'),
  });

  const toggleActive = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const { error } = await supabase.from('recurring_assignment_series').update({ active }).eq('company_id', companyId).eq('id', id).select('id').single();
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['recurring-series'] }),
    onError: () => toast.error('Det gick inte att ändra seriens status. Försök igen.'),
  });

  const generate = async (seriesId?: string) => {
    if (!companyId || generating) return;
    setManual([]);
    setManualResult('');
    setGenerating(true);
    setNotice('');
    try {
      const { data, error } = await supabase.functions.invoke('generate-recurring-assignments', {
        body: { horizon_days: 14, ...(seriesId ? { series_id: seriesId } : {}) },
      });
      if (error) throw error;
      if (!Number.isInteger(data?.generated) || data.generated < 0 || data.error) throw new Error();
      const message = data.generated > 0
        ? data.generated === 1 ? 'Ett nytt uppdrag skapades.' : `${data.generated} nya uppdrag skapades.`
        : data.considered > 0
          ? 'Alla uppdrag för perioden finns redan.'
          : 'Inga nya körningar är planerade de närmaste 14 dagarna.';
      toast.success(message);
      if (data.logged === false) setNotice(`${message} Historiken kunde inte uppdateras.`);
      qc.invalidateQueries({ queryKey: ['assignments'] });
    } catch (e) {
      const message = await describeFailure(e, () => {
        if (role === 'admin') setManual((series ?? []).filter(s => s.active && s.company_id === companyId && (!seriesId || s.id === seriesId)));
      });
      toast.error(message);
      setNotice(message);
    } finally {
      qc.invalidateQueries({ queryKey: ['recurring-generation-runs', companyId] });
      setGenerating(false);
    }
  };

  const generateManually = async (item: Series) => {
    if (role !== 'admin' || !companyId || item.company_id !== companyId || generating || !manual.includes(item)) return;
    setGenerating(true);
    setNotice('');
    setManualResult('');
    try {
      const result = await createManually(item);
      if (result.error) setNotice(result.error);
      if (result.message) {
        setManualResult(`${item.title} · ${result.message} Det manuella försöket visas inte i serverns historik.`);
        setManual(items => items.filter(s => s.id !== item.id));
      }
    } catch {
      setNotice('Kunde inte bekräfta resultatet. Kontrollera tiderna och planeringen innan du försöker igen.');
    } finally {
      qc.invalidateQueries({ queryKey: ['assignments'] });
      qc.invalidateQueries({ queryKey: ['recurring-series', companyId] });
      setGenerating(false);
    }
  };

  const openEdit = (s: Series) => {
    setForm({
      id: s.id,
      title: s.title,
      address: s.address,
      customer_id: s.customer_id,
      assigned_driver_id: s.assigned_driver_id,
      instructions: s.instructions ?? '',
      priority: (s.priority as FormState['priority']) ?? 'normal',
      scheduled_time: (s.scheduled_time ?? '08:00').slice(0, 5),
      duration_minutes: s.duration_minutes ?? 60,
      frequency: s.frequency as Frequency,
      weekdays: (s.weekdays as number[]) ?? [],
      day_of_month: s.day_of_month ?? null,
      start_date: s.start_date,
      end_date: s.end_date,
      active: s.active,
    });
    setDialogOpen(true);
  };

  const openNew = () => { setForm(emptyForm()); setDialogOpen(true); };
  const toggleWeekday = (v: number) => setForm(f => ({
    ...f, weekdays: f.weekdays.includes(v) ? f.weekdays.filter(w => w !== v) : [...f.weekdays, v].sort(),
  }));

  return (
    <AdminLayout title="Återkommande uppdrag" description="Skapa uppdrag för de närmaste 14 dagarna utifrån aktiva serier.">
      <div className="space-y-5 max-w-6xl">
        <div className="flex flex-wrap gap-2">
          <Button onClick={openNew} disabled={!companyId}><Plus className="h-4 w-4 mr-1" /> Ny serie</Button>
          <Button variant="outline" onClick={() => generate()} disabled={generating || !series?.some(item => item.active)}>
            <RefreshCw className={`h-4 w-4 mr-1 ${generating ? 'animate-spin' : ''}`} /> Generera nu (alla aktiva serier)
          </Button>
        </div>

        {notice && <p role="alert" className="rounded-md border p-3 text-sm text-destructive">{notice}</p>}
        {manualResult && <p role="status" className="rounded-md border p-3 text-sm">{manualResult}</p>}
        {role === 'admin' && manual.some(s => s.company_id === companyId) && (
          <section className="grid gap-2 rounded-md border p-3 text-sm">
            <p>Du kan skapa saknade uppdrag manuellt för de närmaste 14 dagarna. Förarna kan få aviseringar. Endast försök via serverfunktionen visas i historiken.</p>
            {manual.filter(s => s.company_id === companyId).map(s => (
              <Button key={s.id} disabled={generating} className="h-auto whitespace-normal" onClick={() => generateManually(s)}>
                Skapa manuellt · {s.title} · {s.scheduled_time.slice(0, 5)}
              </Button>
            ))}
          </section>
        )}
        <div className="admin-table-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Titel</TableHead>
                <TableHead>Kund</TableHead>
                <TableHead>Förare</TableHead>
                <TableHead>Frekvens</TableHead>
                <TableHead>Tid</TableHead>
                <TableHead>Aktiv</TableHead>
                <TableHead className="text-right">Åtgärder</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Laddar...</TableCell></TableRow>
              )}
              {isError && (
                <TableRow><TableCell colSpan={7} className="text-center py-8">
                  <span role="alert">Det gick inte att läsa serierna.</span>
                  <Button variant="link" onClick={() => refetch()}>Försök igen</Button>
                </TableCell></TableRow>
              )}
              {!isLoading && !isError && (series?.length ?? 0) === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-12">
                  <p className="font-medium text-foreground mb-1">Inga återkommande serier ännu</p>
                  <p className="text-sm">Välj Ny serie för att ange dagar, tid, kund och förare.</p>
                </TableCell></TableRow>
              )}
              {series?.map(s => {
                const customer = customers?.find(c => c.id === s.customer_id);
                const driver = drivers?.find(d => d.id === s.assigned_driver_id);
                return (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.title}</TableCell>
                    <TableCell>{customer?.name ?? '–'}</TableCell>
                    <TableCell>{driver?.full_name ?? '–'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{frequencyLabel(s)}</TableCell>
                    <TableCell className="font-mono text-sm">{s.scheduled_time?.slice(0, 5)} · {s.duration_minutes} min</TableCell>
                    <TableCell>
                      <Switch aria-label={`Aktiv serie: ${s.title}`} disabled={toggleActive.isPending} checked={s.active} onCheckedChange={(v) => toggleActive.mutate({ id: s.id, active: v })} />
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button size="sm" variant="ghost" onClick={() => generate(s.id)} disabled={generating || !s.active} aria-label={`Generera nu: ${s.title}`} title="Generera nu">
                        <Play className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" aria-label={`Redigera ${s.title}`} onClick={() => openEdit(s)}><Pencil className="h-4 w-4" /></Button>
                      <Button size="sm" variant="ghost" aria-label={`Ta bort ${s.title}`} onClick={() => {
                        if (confirm(`Ta bort serien "${s.title}"? Redan genererade uppdrag behålls.`)) remove.mutate(s.id);
                      }}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        <div className="rounded-xl border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
          Välj ”Generera nu” för att lägga till körningar i planeringen. Dagar som redan har uppdrag i samma serie hoppas över.
        </div>

        <GenerationRunsPanel companyId={companyId} />
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{form.id ? 'Redigera serie' : 'Ny återkommande serie'}</DialogTitle>
            <DialogDescription>När du har sparat serien kan du skapa uppdrag för de närmaste 14 dagarna.</DialogDescription>
          </DialogHeader>

          <form className="grid gap-4 py-2" onSubmit={event => {
            event.preventDefault();
            if (canSave && !upsert.isPending) upsert.mutate(form);
          }}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="series-title">Titel</Label>
                <Input id="series-title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Morgontur City" />
              </div>
              <div>
                <Label htmlFor="series-priority">Prioritet</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as FormState['priority'] })}>
                  <SelectTrigger id="series-priority"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Låg</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="urgent">Brådskande</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="series-address">Adress</Label>
              <Input id="series-address" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="series-customer_id">Kund</Label>
                <Select value={form.customer_id} onValueChange={(v) => setForm({ ...form, customer_id: v })}>
                  <SelectTrigger id="series-customer_id"><SelectValue placeholder="Välj kund" /></SelectTrigger>
                  <SelectContent>{customers?.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="series-assigned_driver_id">Förare</Label>
                <Select value={form.assigned_driver_id} onValueChange={(v) => setForm({ ...form, assigned_driver_id: v })}>
                  <SelectTrigger id="series-assigned_driver_id"><SelectValue placeholder="Välj förare" /></SelectTrigger>
                  <SelectContent>{drivers?.map(d => <SelectItem key={d.id} value={d.id}>{d.full_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="series-scheduled_time">Starttid</Label>
                <SwedishDateInput id="series-scheduled_time" type="time" required value={form.scheduled_time}
                  onValueChange={value => setForm({ ...form, scheduled_time: value })} />
              </div>
              <div>
                <Label htmlFor="series-duration_minutes">Längd (min)</Label>
                <Input id="series-duration_minutes" type="number" min={5} value={form.duration_minutes} onChange={e => setForm({ ...form, duration_minutes: Number(e.target.value) || 0 })} />
              </div>
            </div>

            <div>
              <Label htmlFor="series-frequency">Frekvens</Label>
              <Select value={form.frequency} onValueChange={(v) => setForm({ ...form, frequency: v as Frequency })}>
                <SelectTrigger id="series-frequency"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Varje dag</SelectItem>
                  <SelectItem value="weekly">Veckovis</SelectItem>
                  <SelectItem value="monthly">Månadsvis</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {form.frequency === 'weekly' && (
              <div>
                <Label>Veckodagar</Label>
                <div className="flex flex-wrap gap-1 mt-1">
                  {WEEKDAYS.map(d => (
                    <Button key={d.v} type="button" size="sm"
                      aria-pressed={form.weekdays.includes(d.v)}
                      variant={form.weekdays.includes(d.v) ? 'default' : 'outline'}
                      onClick={() => toggleWeekday(d.v)}>{d.l}</Button>
                  ))}
                </div>
              </div>
            )}

            {form.frequency === 'monthly' && (
              <div>
                <Label htmlFor="series-day_of_month">Dag i månaden (1–31)</Label>
                <Input id="series-day_of_month" type="number" min={1} max={31} value={form.day_of_month ?? ''}
                  onChange={e => setForm({ ...form, day_of_month: Number(e.target.value) || null })} />
                <p className="text-xs text-muted-foreground mt-1">Om månaden har färre dagar används sista dagen.</p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="series-start_date">Startdatum</Label>
                <SwedishDateInput id="series-start_date" type="date" required value={form.start_date}
                  onValueChange={value => setForm({ ...form, start_date: value })} />
              </div>
              <div>
                <Label htmlFor="series-end_date">Slutdatum (valfritt)</Label>
                <SwedishDateInput id="series-end_date" type="date" value={form.end_date ?? ''}
                  onValueChange={value => setForm({ ...form, end_date: value || null })} />
              </div>
            </div>

            <div>
              <Label htmlFor="series-instructions">Instruktioner</Label>
              <Textarea id="series-instructions" rows={2} value={form.instructions} onChange={e => setForm({ ...form, instructions: e.target.value })} />
            </div>

            <div className="flex items-center gap-2">
              <Switch id="series-active" checked={form.active} onCheckedChange={v => setForm({ ...form, active: v })} />
              <Label htmlFor="series-active">Aktiv</Label>
            </div>
            {datesReversed && <p role="alert" className="text-sm text-destructive">Slutdatum får inte vara före startdatum.</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Avbryt</Button>
              <Button type="submit" disabled={!canSave || upsert.isPending}>
                {upsert.isPending ? 'Sparar...' : 'Spara'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

type RunRow = {
  id: string;
  triggered_by: string;
  started_at: string;
  finished_at: string | null;
  generated: number;
  considered: number;
  series_count: number;
  horizon_days: number | null;
  status: 'success' | 'error';
  error: string | null;
};

function sourceLabel(source: string) {
  return source === 'admin' ? 'Manuell' : source === 'cron' ? 'Schemalagd' : 'Automatisk';
}

function GenerationRunsPanel({ companyId }: { companyId: string | null }) {
  const { data: runs, isLoading, refetch, isFetching, isError } = useQuery({
    queryKey: ['recurring-generation-runs', companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('recurring_generation_runs')
        .select('id, triggered_by, started_at, finished_at, generated, considered, series_count, horizon_days, status, error')
        .eq('company_id', companyId)
        .order('started_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return (data ?? []) as RunRow[];
    },
    refetchInterval: 30_000,
  });

  const last = runs?.[0];
  const lastSuccess = runs?.find((r) => r.status === 'success');
  const lastError = runs?.find((r) => r.status === 'error');

  return (
    <div className="border rounded-lg bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 p-4 border-b">
        <div>
          <h3 className="text-sm font-semibold">Genereringshistorik</h3>
          <p className="text-xs text-muted-foreground">Företagets 20 senaste försök att skapa uppdrag.</p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`h-4 w-4 mr-1 ${isFetching ? 'animate-spin' : ''}`} /> Uppdatera
        </Button>
      </div>

      {isError ? (
        <p role="alert" className="p-4 text-sm text-destructive">Kunde inte hämta historiken. Välj Uppdatera för att försöka igen.</p>
      ) : isLoading ? (
        <div className="p-4 text-sm text-muted-foreground">Läser in…</div>
      ) : !runs?.length ? (
        <div className="p-6 text-center text-sm text-muted-foreground">Det finns ingen sparad historik ännu.</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 border-b bg-muted/20">
            <div>
              <div className="text-xs text-muted-foreground">Senaste körning</div>
              <div className="text-sm font-medium">
                {last ? formatDistanceToNow(new Date(last.started_at), { addSuffix: true, locale: sv }) : '—'}
              </div>
              {last && (
                <div className="text-xs text-muted-foreground">
                  {sourceLabel(last.triggered_by)} · {last.status === 'success' ? `${last.generated} nya` : 'fel'}
                </div>
              )}
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Senaste lyckade</div>
              <div className="text-sm font-medium">
                {lastSuccess ? formatDistanceToNow(new Date(lastSuccess.started_at), { addSuffix: true, locale: sv }) : '—'}
              </div>
              {lastSuccess && (
                <div className="text-xs text-muted-foreground">
                  {lastSuccess.generated} nya · {lastSuccess.series_count} {lastSuccess.series_count === 1 ? 'serie' : 'serier'}
                </div>
              )}
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Senaste fel</div>
              <div className="text-sm font-medium">
                {lastError ? formatDistanceToNow(new Date(lastError.started_at), { addSuffix: true, locale: sv }) : 'Inget registrerat i listan'}
              </div>
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8"></TableHead>
                <TableHead>Tid</TableHead>
                <TableHead>Källa</TableHead>
                <TableHead className="text-right">Skapade</TableHead>
                <TableHead className="text-right">Planerade</TableHead>
                <TableHead className="text-right">Serier</TableHead>
                <TableHead>Fel</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {runs.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <span className="sr-only">{r.status === 'success' ? 'Klart' : 'Fel'}</span>
                    {r.status === 'success'
                      ? <CheckCircle2 className="h-4 w-4 text-success" />
                      : <XCircle className="h-4 w-4 text-destructive" />}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs">
                    {new Date(r.started_at).toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' })}
                  </TableCell>
                  <TableCell className="text-xs">{sourceLabel(r.triggered_by)}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{r.generated}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{r.considered}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{r.series_count}</TableCell>
                  <TableCell className="text-xs text-destructive min-w-[180px] max-w-[280px]">
                    {r.status === 'error' ? generationErrorMessage(r.error) : ''}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      )}
    </div>
  );
}
