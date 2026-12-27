import { needsBillingReview } from '@/features/invoicing/billing-followup';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '@/components/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { useAssignments, useCustomers } from '@/hooks/useData';
import { csvCell, invoiceReadiness } from '@/lib/invoice-readiness';
import { useAssignmentDeviations } from '@/lib/assignment-deviations';
import { format } from 'date-fns';
import { sv } from 'date-fns/locale';
import { FileSpreadsheet, FilePlus2, Search } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/EmptyState';
import { basisSummary, invoiceBasisStats, useInvoiceExtras } from '@/features/invoicing/invoice-basis';
import { shipmentFromRow } from '@/features/shipment/shipment';
import { formatMinutes } from '@/features/waiting-time/waiting-time';

type StatusFilter = 'aged' | 'uninvoiced' | 'review' | 'ready' | 'invoiced' | 'all';

const fmtSek = (v: number) =>
  new Intl.NumberFormat('sv-SE', { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }).format(v || 0);

export default function AdminInvoiceBasis() {
  const { data: assignments, isLoading, isError, refetch } = useAssignments();
  const { data: customers } = useCustomers();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('uninvoiced');
  const [customerId, setCustomerId] = useState<string>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [invoicePanel, setInvoicePanel] = useState(false);
  const deviations=useAssignmentDeviations();
  const openCounts=useMemo(()=>{const counts=new Map<string,number>();for(const d of deviations.data??[])counts.set(d.assignment_id,(counts.get(d.assignment_id)??0)+1);return counts;},[deviations.data]);

  const completedAssignments = useMemo(() => {
    return (assignments ?? []).filter((a) => a.status === 'completed');
  }, [assignments]);
  // Driver extras and waiting time use the same line logic as the invoice, so the basis shows what will be invoiced.
  const uninvoicedIds = useMemo(() => completedAssignments.filter(a => !a.invoiced).map(a => a.id), [completedAssignments]);
  const extras = useInvoiceExtras(uninvoicedIds);
  const readiness=useCallback((a:NonNullable<typeof assignments>[number])=>{
    const deviationsAvailable=!deviations.isPending&&!deviations.isError;
    if(a.invoiced) return {...invoiceReadiness(a,openCounts.get(a.id)??0,deviationsAvailable),extrasAmount:0,waitingMinutes:0};
    return basisSummary(a,extras.isError ? null : extras.data?.get(a.id)??null,openCounts.get(a.id)??0,deviationsAvailable);
  },[openCounts,deviations.isPending,deviations.isError,extras.data,extras.isError]);

  const matching = useMemo(() => {
    return completedAssignments.filter((a) => {
      if (customerId !== 'all' && a.customer_id !== customerId) return false;
      if (search) {
        const q = search.toLowerCase();
        const hay = `${a.title} ${a.address} ${a.customer?.name ?? ''} ${a.driver?.full_name ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [completedAssignments, customerId, search]);

  const stats = useMemo(() => invoiceBasisStats(matching, readiness), [matching, readiness]);
  const aged = useMemo(() => {
    const now = Date.now();
    return matching.filter(a => needsBillingReview(a, now))
      .sort((a,b) => Date.parse(a.actual_stop!) - Date.parse(b.actual_stop!));
  }, [matching]);
  const filtered = useMemo(() => status === 'aged' ? aged : matching.filter(a => {
    if (status === 'all') return true;
    if (status === 'invoiced') return a.invoiced;
    if (a.invoiced) return false;
    return status === 'uninvoiced' || (status === 'ready' ? readiness(a).ready : !readiness(a).ready);
  }), [matching, status, readiness, aged]);

  // Group by customer for the "skapa underlag" workflow
  const groupedByCustomer = useMemo(() => {
    const map = new Map<string, { month: string; customer: (typeof filtered)[number]['customer']; assignments: (typeof filtered)[number][]; total: number; hours: number }>();
    filtered.forEach((a) => {
      if (!a.customer_id || !readiness(a).ready) return;
      const { hours, amount } = readiness(a);
      const month = format(new Date(a.actual_start || a.scheduled_start), 'yyyy-MM');
      const key = `${a.customer_id}:${month}`;
      const entry = map.get(key) ?? { month, customer: a.customer, assignments: [], total: 0, hours: 0 };
      entry.assignments.push(a);
      entry.total += amount ?? 0;
      entry.hours += hours ?? 0;
      map.set(key, entry);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [filtered, readiness]);

  const selectedGroups = groupedByCustomer.filter(group => group.assignments.some(a => selected.has(a.id)));
  const eligible=filtered.filter(a=>readiness(a).ready);
  const selectedVisible=filtered.filter(a=>selected.has(a.id));
  const selectedForInvoice=selectedVisible.filter(a=>readiness(a).ready);
  const toggleAll=()=>setSelected(previous=>{
    const result=new Set(previous);const all=eligible.length>0&&eligible.every(a=>previous.has(a.id));
    for(const a of eligible){if(all)result.delete(a.id);else result.add(a.id);}return result;
  });

  const toggleOne = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const exportCsv = () => {
    const rows = (selectedVisible.length ? selectedVisible : filtered).map((a) => {
      const { hours, amount, extrasAmount, waitingMinutes } = readiness(a);
      return {
        Datum: a.actual_start ? format(new Date(a.actual_start), 'yyyy-MM-dd', { locale: sv }) : '',
        Uppdrag: a.title,
        Kund: a.customer?.name ?? '',
        Kundreferens: shipmentFromRow(a).customer_reference ?? '',
        Förare: a.driver?.full_name ?? '',
        Adress: a.address,
        Timmar: hours?.toFixed(2) ?? '',
        Belopp: amount?.toFixed(2) ?? '',
        'Varav tillägg och väntetid': extrasAmount ? extrasAmount.toFixed(2) : '',
        'Väntetid (min)': waitingMinutes || '',
        Kontroll: readiness(a).issues.join('; '),
        Status: a.invoiced ? 'Fakturerat' : 'Ej fakturerat',
      };
    });
    if (rows.length === 0) {
      toast.error('Inga rader att exportera');
      return;
    }
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(';'),
      ...rows.map((r) => headers.map((h) => csvCell(r[h as keyof typeof r])).join(';')),
    ].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fakturaunderlag-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exporterade ${rows.length} rader`);
  };

  const createInvoiceUrl = (custId?: string, ids?: string[]) => {
    const params = new URLSearchParams();
    if (custId) params.set('customer', custId);
    if (ids && ids.length) params.set('assignments', ids.join(','));
    return `/admin/invoices/new${params.toString() ? `?${params}` : ''}`;
  };

  if (isError) {
    return <AdminLayout title="Fakturaunderlag">
      <div role="alert" className="space-y-3">
        <p>Uppdragen kunde inte hämtas. Beloppen kan inte visas just nu.</p>
        <Button variant="outline" onClick={() => void refetch()}>Försök igen</Button>
      </div>
    </AdminLayout>;
  }
  if (isLoading) {
    return (
      <AdminLayout title="Fakturaunderlag">
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Fakturaunderlag" description="Granska slutförda uppdrag, leveransbevis och avvikelser före fakturering">
      {extras.isError&&<div role="status" className="rounded-lg border border-warning/30 bg-warning/10 p-4 mb-5 text-sm text-warning">Förarens tillval och väntetid kunde inte kontrolleras. Fakturering från denna lista väntar tills kontrollen fungerar.<Button variant="outline" size="sm" className="ml-3" onClick={()=>void extras.refetch()}>Försök igen</Button></div>}
      {(deviations.isPending||deviations.isError)&&<div role="status" className="rounded-lg border border-warning/30 bg-warning/10 p-4 mb-5 text-sm text-warning">{deviations.isError?'Avvikelserna kunde inte kontrolleras. Fakturering från denna lista väntar tills kontrollen fungerar.':'Kontrollerar öppna avvikelser…'}{deviations.isError&&<Button variant="outline" size="sm" className="ml-3" onClick={()=>void deviations.refetch()}>Försök igen</Button>}</div>}
      <p className="mb-2 text-sm text-muted-foreground">Översikten visar alla statusar för vald kund och sökning.</p>
      <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-5">
        {[
          ['Färdiga att fakturera', stats.readyCount],
          ['Att fakturera', fmtSek(stats.readyAmount)],
          ['Kunder att fakturera', stats.customerCount],
          ['Fakturerade', stats.invoicedCount],
        ].map(([label, value]) => <div key={label} className="admin-kpi"><p className="text-muted-foreground">{label}</p><p className="admin-kpi-value" data-long={String(value).length > 4 || undefined}>{String(value).replace(/\skr$/, '')}{String(value).endsWith('kr') && <span> kr</span>}</p></div>)}
        <div className="admin-kpi col-span-2 xl:col-span-1">
          <p className="text-muted-foreground">Att granska</p>
          <p className="mt-4 text-2xl font-semibold tabular-nums">{stats.reviewCount} uppdrag</p>
          {stats.reviewCount > 0 && <p className="text-sm text-warning">
            {stats.missingAmountCount < stats.reviewCount && <span className="block">Preliminärt {fmtSek(stats.reviewAmount)}</span>}
            {stats.missingAmountCount > 0 && <span className="block">{stats.missingAmountCount} saknar belopp</span>}
          </p>}
        </div>
      </div>

      {aged.length > 0 && (status === 'uninvoiced' || status === 'aged') && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4 text-sm">
          <div>
            <p className="font-medium">Ofakturerat i minst sju dygn · {aged.length} uppdrag</p>
            <p>Äldsta avslut {format(new Date(aged[0].actual_stop!), 'yyyy-MM-dd')}. Kontrollera avtalad fakturaperiod och eventuella hinder.</p>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => setStatus(status === 'aged' ? 'uninvoiced' : 'aged')}>
            {status === 'aged' ? 'Visa alla ofakturerade' : 'Granska äldsta först'}
          </Button>
        </div>
      )}

      {/* Per-customer summary cards */}
      {(status === 'uninvoiced' || status === 'ready') && groupedByCustomer.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">Per kund och månad</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {groupedByCustomer.map((group) => (
                <div key={`${group.customer?.id}:${group.month}`} className="border rounded-lg p-4 hover:bg-accent/50 transition-colors">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <Checkbox aria-label={`Välj ${group.customer?.name} ${group.month}`} checked={group.assignments.every(a=>selected.has(a.id)) ? true : group.assignments.some(a=>selected.has(a.id)) ? 'indeterminate' : false} onCheckedChange={checked=>setSelected(previous=>{const next=new Set(previous);group.assignments.forEach(a=>checked ? next.add(a.id) : next.delete(a.id));return next;})} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{group.customer?.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(`${group.month}-01T12:00:00`), 'MMMM yyyy', {locale:sv})} · {group.assignments.length} uppdrag
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-medium tabular-nums text-right">{fmtSek(group.total)}</span>
                  </div>
                  <Button asChild size="sm" className="w-full mt-2">
                    <Link to={createInvoiceUrl(group.customer?.id, group.assignments.map((a) => a.id))}>
                      <FilePlus2 className="h-4 w-4 mr-2" /> Skapa faktura
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters + table */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:flex-wrap gap-3 mb-4">
            <div className="relative flex-1 md:min-w-[240px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                aria-label="Sök uppdrag, kund eller förare"
                placeholder="Sök på uppdrag, kund, förare..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={status} onValueChange={(v) => setStatus(v as StatusFilter)}>
              <SelectTrigger aria-label="Faktureringsstatus" className="w-full md:w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="uninvoiced">Ej fakturerade</SelectItem>
                <SelectItem value="aged">Minst sju dygn</SelectItem>
                <SelectItem value="ready">Att fakturera</SelectItem>
                <SelectItem value="review">Att granska</SelectItem>
                <SelectItem value="invoiced">Fakturerade</SelectItem>
                <SelectItem value="all">Alla slutförda</SelectItem>
              </SelectContent>
            </Select>
            <Select value={customerId} onValueChange={setCustomerId}>
              <SelectTrigger aria-label="Kund" className="w-full md:w-56"><SelectValue placeholder="Alla kunder" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alla kunder</SelectItem>
                {(customers ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={exportCsv}>
              <FileSpreadsheet className="h-4 w-4 mr-2" /> {selectedVisible.length ? `Exportera markerade (${selectedVisible.length})` : 'Exportera CSV'}
            </Button>
            {selectedForInvoice.length > 0 && (() => {
              const selArr = selectedForInvoice;
              const custIds = new Set(selArr.map((a) => a.customer_id));
              if (custIds.size === 1) {
                const cid = [...custIds][0];
                return (
                  <Button asChild>
                    <Link to={createInvoiceUrl(cid, selArr.map((a) => a.id))}>
                      <FilePlus2 className="h-4 w-4 mr-2" /> Skapa faktura ({selectedForInvoice.length})
                    </Link>
                  </Button>
                );
              }
              return (
                <Button disabled title="Markerade uppdrag tillhör olika kunder">
                  <FilePlus2 className="h-4 w-4 mr-2" /> Olika kunder
                </Button>
              );
            })()}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={FilePlus2}
              title="Inga underlag här ännu."
              actionLabel="Visa uppdrag"
              actionHref="/admin/assignments"
              description={status === 'uninvoiced' && matching.length > 0 ? 'Alla matchande uppdrag är fakturerade.' : 'Inga uppdrag matchar filtret.'}
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox
                        checked={eligible.length > 0 && eligible.every(a=>selected.has(a.id))}
                        disabled={eligible.length===0}
                        aria-label="Markera alla färdiga uppdrag"
                        onCheckedChange={toggleAll}
                      />
                    </TableHead>
                    <TableHead>Datum</TableHead>
                    <TableHead>Uppdrag</TableHead>
                    <TableHead>Kund</TableHead>
                    <TableHead>Förare</TableHead>
                    <TableHead className="text-right">Timmar</TableHead>
                    <TableHead className="min-w-[140px] text-right">Belopp</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((a) => {
                    const { hours, amount, extrasAmount, waitingMinutes } = readiness(a);
                    return (
                      <TableRow key={a.id}>
                        <TableCell>
                          <Checkbox aria-label={`Markera ${a.title}`} disabled={!readiness(a).ready} checked={selected.has(a.id)} onCheckedChange={() => toggleOne(a.id)} />
                        </TableCell>
                        <TableCell className="text-sm">
                          {a.actual_start ? format(new Date(a.actual_start), 'd MMM yyyy', { locale: sv }) : '—'}
                        </TableCell>
                        <TableCell>
                          <Link to={`/admin/assignments/${a.id}`} className="font-medium hover:underline">
                            {a.title}
                          </Link>
                        </TableCell>
                        <TableCell>{a.customer?.name ?? '—'}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{a.driver?.full_name ?? '—'}</TableCell>
                        <TableCell className="text-right tabular-nums">{hours?.toFixed(2) ?? '—'}</TableCell>
                        <TableCell className="text-right tabular-nums font-medium">{amount===null?'Saknas':fmtSek(amount)}{extrasAmount>0&&<span className="block text-xs font-normal text-muted-foreground">inkl. tillägg {fmtSek(extrasAmount)}</span>}{waitingMinutes>0&&<span className="block text-xs font-normal text-muted-foreground">väntetid {formatMinutes(waitingMinutes)}</span>}</TableCell>
                        <TableCell>
                          {a.invoiced ? (
                            <Badge variant="success">
                              Fakturerat
                            </Badge>
                          ) : (
                            <Badge variant={readiness(a).ready ? 'bill' : 'warning'}>
                              {readiness(a).ready ? 'Att fakturera' : 'Behöver granskas'}
                            </Badge>
                          )}
                          {!a.invoiced&&readiness(a).issues.length>0&&<ul className="mt-2 text-xs text-warning space-y-1">{readiness(a).issues.map(issue=><li key={issue}>{issue}</li>)}</ul>}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
      <div className="sticky bottom-20 lg:bottom-5 z-20 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card px-6 py-4 shadow-sm">
       <p className="text-sm text-muted-foreground">{selectedGroups.length} kund- och månadsunderlag valda</p><Button disabled={!selectedGroups.length} onClick={()=>setInvoicePanel(true)}>Skapa fakturor ({selectedGroups.length})</Button>
      </div>
      <Sheet open={invoicePanel} onOpenChange={setInvoicePanel}><SheetContent className="admin-panel"><SheetHeader className="mb-6 text-left"><SheetTitle>Skapa fakturor ({selectedGroups.length})</SheetTitle><SheetDescription>Granska och skapa en faktura per kund och månad.</SheetDescription></SheetHeader><div className="space-y-4">{selectedGroups.map(group=><div className="rounded-2xl border p-4" key={`${group.customer?.id}:${group.month}`}><p className="font-medium">{group.customer?.name}</p><p className="mt-1 text-sm text-muted-foreground">{group.month} · {group.assignments.filter(a=>selected.has(a.id)).length} uppdrag</p><Button className="mt-4" asChild><Link to={createInvoiceUrl(group.customer?.id,group.assignments.filter(a=>selected.has(a.id)).map(a=>a.id))}>Granska faktura</Link></Button></div>)}</div></SheetContent></Sheet>
    </AdminLayout>
  );
}