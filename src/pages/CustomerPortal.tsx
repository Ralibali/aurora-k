import { useState, useEffect, useMemo, useCallback } from 'react';
import { fetchSupabaseFunction } from '@/lib/supabase-url';
import { usePageMeta } from '@/lib/use-page-meta';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ClipboardList, ShoppingCart, Receipt, Search, CalendarPlus, MessageCircle, Clock, MapPin, Route, AlertTriangle, CheckCircle2, FileSignature, Camera, ExternalLink } from 'lucide-react';
import { BookingRequestForm } from '@/components/portal/BookingRequestForm';
import { PortalChat } from '@/components/portal/PortalChat';
import { PortalInvoiceDownloadButton } from '@/components/portal/PortalInvoiceDownloadButton';
import { AuroraBrand } from '@/components/AuroraBrand';
import '@/components/portal/portal-workspace.css';

interface PortalCustomer { id: string; name: string; email?: string | null; phone?: string | null; }
interface PortalAssignment {
  id: string; title: string; status: string; scheduled_start?: string; scheduled_end?: string | null;
  actual_start?: string | null; actual_stop?: string | null;
  pickup_address?: string | null; delivery_address?: string | null; address?: string | null;
  service_type?: string | null; priority?: string | null; tracking_token?: string | null;
  consignment_photo_url?: string | null; signature_url?: string | null;
  require_photo?: boolean | null; require_signature?: boolean | null;
  driver?: { full_name?: string | null } | null;
}
interface PortalOrder { id: string; order_number: string; title: string; status: string; }
interface PortalInvoice {
  id: string; invoice_number: number; invoice_date: string; due_date: string;
  total_inc_vat?: number; status: string; lines?: unknown; assignment_ids?: string[];
  total_ex_vat?: number; vat_amount?: number; reference?: string | null; message?: string | null;
}
interface PortalBooking { id: string; title?: string; preferred_date?: string | null; status?: string; [key: string]: unknown; }
interface PortalSettings {
  company_name: string; org_number: string | null; address: string | null; zip_city: string | null;
  email: string | null; phone: string | null; bankgiro: string | null; plusgiro: string | null; vat_number: string | null;
}
interface PortalData {
  customer?: PortalCustomer;
  settings?: PortalSettings | null;
  assignments?: PortalAssignment[];
  orders?: PortalOrder[];
  invoices?: PortalInvoice[];
  bookings?: PortalBooking[];
}

const statusLabels: Record<string, string> = {
  pending: 'Väntande', unassigned: 'Planerad', delayed: 'Försenad', active: 'Aktiv', in_progress: 'Pågår', completed: 'Slutförd',
  cancelled: 'Avbruten', draft: 'Utkast', sent: 'Skickad', paid: 'Betald', overdue: 'Förfallen',
};

// Planned is blue, on the road green and done violet, as in the rest of the app.
const statusVariants: Record<string, BadgeProps['variant']> = {
  pending: 'info', unassigned: 'info', sent: 'info', active: 'success', in_progress: 'success', paid: 'success',
  completed: 'bill', delayed: 'warning', overdue: 'destructive',
};
const statusVariant = (s: string) => statusVariants[s] ?? 'secondary';

function routeText(a: PortalAssignment) {
  if (a.pickup_address && a.delivery_address) return `${a.pickup_address} → ${a.delivery_address}`;
  return a.pickup_address || a.delivery_address || a.address || 'Adress saknas';
}

function formatDateTime(value?: string | null) {
  if (!value) return '—';
  return new Date(value).toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm', dateStyle: 'medium', timeStyle: 'short' });
}

function hasDeliveryProof(a: PortalAssignment) {
  return Boolean(a.actual_stop || a.consignment_photo_url || a.signature_url);
}

function DeliveryProofCard({ assignment }: { assignment: PortalAssignment }) {
  return (
    <Card id={`portal-proof-${assignment.id}`} tabIndex={-1} className="portal-surface portal-proof overflow-hidden scroll-mt-6 outline-none">
      <CardHeader className="border-b bg-muted/40">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="text-base">{assignment.title}</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">{routeText(assignment)}</p>
          </div>
          <Badge variant={statusVariant(assignment.status)}>{statusLabels[assignment.status] || assignment.status}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">Planerad</p><p className="mt-1 text-sm font-medium">{formatDateTime(assignment.scheduled_start)}</p></div>
          <div className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">Slutförd</p><p className="mt-1 text-sm font-medium">{formatDateTime(assignment.actual_stop)}</p></div>
          <div className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">Förare</p><p className="mt-1 text-sm font-medium">{assignment.driver?.full_name || '—'}</p></div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-[24px] border bg-card p-3">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold"><Camera className="h-4 w-4" /> Fraktsedel / foto</div>
            {assignment.consignment_photo_url ? (
              <a href={assignment.consignment_photo_url} target="_blank" rel="noreferrer" className="block" aria-label={`Öppna fraktsedelsfoto för ${assignment.title} i ny flik`}>
                <img src={assignment.consignment_photo_url} alt="Fraktsedelsfoto" loading="lazy" className="max-h-72 w-full rounded-lg border object-contain" />
              </a>
            ) : <p className="text-sm text-muted-foreground">Inget foto uppladdat.</p>}
          </div>
          <div className="rounded-[24px] border bg-card p-3">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold"><FileSignature className="h-4 w-4" /> Mottagarsignatur</div>
            {assignment.signature_url ? (
              <a href={assignment.signature_url} target="_blank" rel="noreferrer" className="block" aria-label={`Öppna mottagarsignatur för ${assignment.title} i ny flik`}>
                <img src={assignment.signature_url} alt="Mottagarsignatur" loading="lazy" className="max-h-72 w-full rounded-[24px] border bg-white object-contain p-3" />
              </a>
            ) : <p className="text-sm text-muted-foreground">Ingen signatur registrerad.</p>}
          </div>
        </div>

        {assignment.tracking_token && (
          <Button asChild variant="outline" className="min-h-11">
            <a href={`/track/${encodeURIComponent(assignment.tracking_token)}`} target="_blank" rel="noreferrer"><ExternalLink className="mr-2 h-4 w-4" /> Öppna spårningssida</a>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export default function CustomerPortal() {
  usePageMeta({ title: 'Kundportal | Aurora Transport', description: '', canonical: 'https://auroratransport.se/portal', noindex: true });
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [data, setData] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadedToken, setLoadedToken] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [activeTab, setActiveTab] = useState('assignments');
  const [query, setQuery] = useState('');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copying' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setActiveTab('assignments');
    setQuery('');
    setCopyStatus('idle');
    setError('');
    setLoading(true);
    setLoadedToken(token);
    const fetchData = async () => {
      try {
        if (!token) throw new Error('Ingen åtkomsttoken angiven');
        const payload = await fetchSupabaseFunction<PortalData>('customer-portal', { token }, { signal: controller.signal });
        if (!payload.customer?.id) throw new Error('Kundportalen gav ett ogiltigt svar.');
        if (!controller.signal.aborted) setData(payload);
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Kunde inte ladda kundportalen.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void fetchData();
    return () => controller.abort();
  }, [token, reload]);

  const assignments: PortalAssignment[] = useMemo(() => data?.assignments ?? [], [data]);
  const invoices: PortalInvoice[] = useMemo(() => data?.invoices ?? [], [data]);
  const orders: PortalOrder[] = useMemo(() => data?.orders ?? [], [data]);
  const bookings: PortalBooking[] = useMemo(() => data?.bookings ?? [], [data]);
  const visibleAssignments = useMemo(() => {
    const search = query.trim().toLocaleLowerCase('sv-SE');
    return search ? assignments.filter(assignment => `${assignment.title} ${routeText(assignment)}`.toLocaleLowerCase('sv-SE').includes(search)) : assignments;
  }, [assignments, query]);
  const customer: PortalCustomer | undefined = data?.customer;
  const settings = data?.settings;

  const stats = useMemo(() => {
    const activeAssignments = assignments.filter((a) => ['pending', 'unassigned', 'active', 'delayed', 'in_progress'].includes(a.status)).length;
    const completedAssignments = assignments.filter((a) => a.status === 'completed').length;
    const openInvoices = invoices.filter((i) => ['draft', 'sent', 'overdue'].includes(i.status)).length;
    const overdue = invoices.filter((i) => i.status === 'overdue').length;
    return { activeAssignments, completedAssignments, openInvoices, overdue };
  }, [assignments, invoices]);

  const nextAssignment = useMemo(() => {
    return [...assignments]
      .filter((a) => a.status !== 'completed' && a.status !== 'cancelled')
      .sort((a, b) => String(a.scheduled_start).localeCompare(String(b.scheduled_start)))[0];
  }, [assignments]);

  const proofAssignments = useMemo(() => assignments.filter((a) => a.status === 'completed' && hasDeliveryProof(a)), [assignments]);

  const handleBookingCreated = useCallback((booking: PortalBooking) => {
    setData((prev: PortalData | null) => prev ? { ...prev, bookings: [booking, ...(prev.bookings || [])] } : prev);
  }, []);

  const openProof = (id: string) => {
    setActiveTab('proof');
    window.requestAnimationFrame(() => {
      const target = document.getElementById(`portal-proof-${id}`);
      target?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      target?.focus({ preventScroll: true });
    });
  };

  const copyPortalLink = async () => {
    if (copyStatus === 'copying') return;
    setCopyStatus('copying');
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(window.location.href);
      setCopyStatus('copied');
    } catch { setCopyStatus('failed'); }
  };

  if (loading || loadedToken !== token) {
    return <div className="portal-workspace min-h-screen p-6" role="status"><span className="sr-only">Hämtar kundportalen…</span><div className="max-w-6xl mx-auto space-y-4 pt-12"><Skeleton className="h-12 w-64" /><Skeleton className="h-96 w-full" /></div></div>;
  }

  if (error) {
    return (
      <div className="portal-workspace flex min-h-screen flex-col items-center justify-center gap-8 p-4">
        <AuroraBrand />
        <Card className="max-w-md rounded-[28px]"><CardContent className="p-8 text-center"><AlertTriangle className="mx-auto mb-4 h-10 w-10 text-destructive" /><div role="alert"><h1 className="text-xl font-bold leading-snug">{error}</h1></div><p className="mt-3 text-base text-muted-foreground">Kontakta oss om problemet kvarstår.</p><Button className="mt-6" variant="outline" onClick={() => setReload(value => value + 1)}>Försök igen</Button></CardContent></Card>
      </div>
    );
  }

  return (
    <div className="portal-workspace min-h-screen">
      <header className="portal-header">
        <div className="portal-topbar"><AuroraBrand /><span>Kundportal</span></div>
        <div className="portal-container">
          <div className="portal-heading"><div><p className="portal-eyebrow">{settings?.company_name || 'Aurora Transport'}</p><h1>{customer?.name}</h1><p className="portal-description">Dina transporter, underlag och förfrågningar.</p></div><div className="portal-actions"><Button className="portal-primary" onClick={() => { setActiveTab('booking'); document.getElementById('portal-tabs')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }); }}><CalendarPlus aria-hidden="true" />Ny bokning</Button><Button variant="outline" disabled={copyStatus === 'copying'} onClick={() => void copyPortalLink()}>{copyStatus === 'copied' ? 'Länken är kopierad' : copyStatus === 'copying' ? 'Kopierar…' : 'Kopiera portallänk'}</Button></div></div>
          {copyStatus === 'copied' && <p role="status" className="mb-5 text-sm text-muted-foreground">Portallänken har kopierats.</p>}
          {copyStatus === 'failed' && <p role="alert" className="mb-5 text-sm text-destructive">Länken kunde inte kopieras. Kopiera adressen från webbläsarens adressfält.</p>}
          <div className="portal-stats">
            <button type="button" onClick={() => setActiveTab('assignments')}><span>Aktiva uppdrag</span><strong>{stats.activeAssignments}</strong></button>
            <button type="button" onClick={() => setActiveTab('proof')}><span>Leveransbevis</span><strong>{proofAssignments.length}</strong></button>
            <button type="button" onClick={() => setActiveTab('invoices')}><span>Öppna fakturor</span><strong>{stats.openInvoices}</strong></button>
            <button type="button" onClick={() => setActiveTab('invoices')} data-attention={stats.overdue > 0}><span>Förfallna fakturor</span><strong>{stats.overdue}</strong></button>
          </div>
        </div>
      </header>
      <main className="portal-container portal-main">
        {nextAssignment && <section className="portal-next" aria-labelledby="portal-next-title"><div><p className="portal-eyebrow">Nästa uppdrag</p><h2 id="portal-next-title">{nextAssignment.title}</h2><p className="portal-next-line"><Clock aria-hidden="true" />{formatDateTime(nextAssignment.scheduled_start)}</p><p className="portal-next-line"><Route aria-hidden="true" />{routeText(nextAssignment)}</p></div><div className="portal-next-actions"><Badge variant={statusVariant(nextAssignment.status)}>{statusLabels[nextAssignment.status] || nextAssignment.status}</Badge>{nextAssignment.tracking_token && <Button asChild variant="outline"><a href={`/track/${encodeURIComponent(nextAssignment.tracking_token)}`} target="_blank" rel="noreferrer">Följ transporten<ExternalLink aria-hidden="true" /></a></Button>}</div></section>}
        <Tabs id="portal-tabs" value={activeTab} onValueChange={setActiveTab} className="portal-tabs">
          <div className="portal-tabs-scroll"><TabsList aria-label="Kundportalens innehåll">
            <TabsTrigger value="assignments"><ClipboardList aria-hidden="true" />Uppdrag</TabsTrigger>
            <TabsTrigger value="proof"><CheckCircle2 aria-hidden="true" />Leveransbevis</TabsTrigger>
            <TabsTrigger value="orders"><ShoppingCart aria-hidden="true" />Beställningar</TabsTrigger>
            <TabsTrigger value="invoices"><Receipt aria-hidden="true" />Fakturor</TabsTrigger>
            <TabsTrigger value="booking"><CalendarPlus aria-hidden="true" />Ny förfrågan</TabsTrigger>
            <TabsTrigger value="chat"><MessageCircle aria-hidden="true" />Chatt</TabsTrigger>
          </TabsList></div>
          <TabsContent value="assignments" className="space-y-4">
            <div className="portal-list-toolbar"><h2>Alla uppdrag <span>{visibleAssignments.length}</span></h2><div className="portal-search"><Search aria-hidden="true" /><label htmlFor="portal-assignment-search" className="sr-only">Sök uppdrag</label><input id="portal-assignment-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Sök på uppdrag eller adress" /></div></div>
            {visibleAssignments.length === 0 ? <div className="portal-empty"><ClipboardList aria-hidden="true" /><p>{query ? 'Inga uppdrag matchar din sökning.' : 'Dina uppdrag visas här när de har planerats.'}</p>{query && <Button variant="link" onClick={() => setQuery('')}>Visa alla uppdrag</Button>}</div> : <>
              <div className="portal-mobile-list">{visibleAssignments.map(assignment => <article key={assignment.id} className="portal-mobile-card"><div className="portal-card-top"><h3>{assignment.title}</h3><Badge variant={statusVariant(assignment.status)}>{statusLabels[assignment.status] || assignment.status}</Badge></div><p className="portal-card-route">{routeText(assignment)}</p><dl><div><dt>Planerat</dt><dd>{formatDateTime(assignment.scheduled_start)}</dd></div>{assignment.service_type && <div><dt>Typ</dt><dd>{assignment.service_type}</dd></div>}</dl>{assignment.status === 'completed' && hasDeliveryProof(assignment) && <Button variant="outline" className="mt-4 w-full" onClick={() => openProof(assignment.id)}>Visa leveransbevis</Button>}</article>)}</div>
              <Card className="portal-desktop-table"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Uppdrag</TableHead><TableHead>Rutt</TableHead><TableHead>Planerat</TableHead><TableHead>Status</TableHead><TableHead>Bevis</TableHead></TableRow></TableHeader><TableBody>{visibleAssignments.map(assignment => <TableRow key={assignment.id}><TableCell><div className="font-medium">{assignment.title}</div>{assignment.service_type && <p className="mt-1 text-xs text-muted-foreground">{assignment.service_type}</p>}</TableCell><TableCell className="max-w-[360px]"><div className="flex gap-2 text-sm text-muted-foreground"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /><span>{routeText(assignment)}</span></div></TableCell><TableCell>{formatDateTime(assignment.scheduled_start)}</TableCell><TableCell><Badge variant={statusVariant(assignment.status)}>{statusLabels[assignment.status] || assignment.status}</Badge></TableCell><TableCell>{assignment.status === 'completed' && hasDeliveryProof(assignment) ? <Button variant="link" size="sm" onClick={() => openProof(assignment.id)}>Visa bevis</Button> : <span className="text-muted-foreground">—</span>}</TableCell></TableRow>)}</TableBody></Table></CardContent></Card>
            </>}
          </TabsContent>
          <TabsContent value="proof"><div className="space-y-4">{proofAssignments.length === 0 ? <div className="portal-empty"><CheckCircle2 aria-hidden="true" /><p>Inga leveransbevis finns ännu.</p></div> : proofAssignments.map(assignment => <DeliveryProofCard key={assignment.id} assignment={assignment} />)}</div></TabsContent>
          <TabsContent value="orders">
            {orders.length === 0 ? <div className="portal-empty"><ShoppingCart aria-hidden="true" /><p>Inga beställningar finns ännu.</p></div> : <><div className="portal-mobile-list">{orders.map(order => <article key={order.id} className="portal-mobile-card"><p className="portal-eyebrow">{order.order_number}</p><div className="portal-card-top"><h3>{order.title}</h3><Badge variant={statusVariant(order.status)}>{statusLabels[order.status] || order.status}</Badge></div></article>)}</div><Card className="portal-desktop-table"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Beställningsnr</TableHead><TableHead>Beställning</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>{orders.map(order => <TableRow key={order.id}><TableCell className="font-mono text-xs">{order.order_number}</TableCell><TableCell className="font-medium">{order.title}</TableCell><TableCell><Badge variant={statusVariant(order.status)}>{statusLabels[order.status] || order.status}</Badge></TableCell></TableRow>)}</TableBody></Table></CardContent></Card></>}
          </TabsContent>
          <TabsContent value="invoices">
            {invoices.length === 0 ? <div className="portal-empty"><Receipt aria-hidden="true" /><p>Dina fakturor visas här när de har skapats.</p></div> : <><div className="portal-mobile-list">{invoices.map(invoice => <article key={invoice.id} className="portal-mobile-card"><div className="portal-card-top"><h3>Faktura #{invoice.invoice_number}</h3><Badge variant={statusVariant(invoice.status)}>{statusLabels[invoice.status] || invoice.status}</Badge></div><p className="portal-invoice-amount">{typeof invoice.total_inc_vat === 'number' ? `${invoice.total_inc_vat.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} kr` : '—'}</p><dl><div><dt>Fakturadatum</dt><dd>{invoice.invoice_date}</dd></div><div><dt>Förfallodatum</dt><dd>{invoice.due_date}</dd></div></dl><div className="portal-invoice-download"><PortalInvoiceDownloadButton invoice={{ ...invoice, customer }} assignments={assignments} settings={settings} /></div></article>)}</div><Card className="portal-desktop-table"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Fakturanr</TableHead><TableHead>Datum</TableHead><TableHead>Förfallodatum</TableHead><TableHead className="text-right">Belopp</TableHead><TableHead>Status</TableHead><TableHead><span className="sr-only">Hämta faktura</span></TableHead></TableRow></TableHeader><TableBody>{invoices.map(invoice => <TableRow key={invoice.id}><TableCell className="font-medium">#{invoice.invoice_number}</TableCell><TableCell>{invoice.invoice_date}</TableCell><TableCell>{invoice.due_date}</TableCell><TableCell className="text-right tabular-nums">{typeof invoice.total_inc_vat === 'number' ? `${invoice.total_inc_vat.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} kr` : '—'}</TableCell><TableCell><Badge variant={statusVariant(invoice.status)}>{statusLabels[invoice.status] || invoice.status}</Badge></TableCell><TableCell className="text-right"><PortalInvoiceDownloadButton invoice={{ ...invoice, customer }} assignments={assignments} settings={settings} /></TableCell></TableRow>)}</TableBody></Table></CardContent></Card></>}
          </TabsContent>
          <TabsContent value="booking"><BookingRequestForm key={token} token={token!} bookings={bookings} onCreated={handleBookingCreated} /></TabsContent>
          <TabsContent value="chat"><PortalChat key={token} token={token!} customerName={customer?.name || 'Kund'} /></TabsContent>
        </Tabs>
      </main>
      <footer className="portal-container portal-footer">{settings?.company_name || 'Aurora Transport'} · Kundportal</footer>
    </div>
  );
}
