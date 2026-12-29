import { isSwedishDate } from '@/lib/swedish-date';
import { SwedishDateInput } from '@/components/ui/swedish-date-input';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, FileText, Zap } from 'lucide-react';
import { AdminLayout } from '@/components/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useCustomers, useAssignments, useNextInvoiceNumber, useSettings } from '@/hooks/useData';
import { useArticles, useCustomerPriceList } from '@/hooks/useNewFeatures';
import { useCreateReliableInvoice } from '@/hooks/useInvoiceTransactions';
import { InvoiceLineEditor } from '@/features/invoicing/InvoiceLineEditor';
import { invoiceLineTotals, type PersistedInvoiceLine } from '@/lib/invoice-lines';
import { calculateDecimalHours, formatSwedishDate } from '@/lib/format';
import { loadAssignmentArticles } from './load-assignment-articles';
import { assignmentInvoiceLines, commonCustomerReference, invoiceLinesError, invoiceSelection, missingInvoiceSources, type InvoiceSelection } from './invoice-preparation';
import { loadWaitingTimes } from '@/features/waiting-time/use-waiting-times';
import { shipmentFromRow } from '@/features/shipment/shipment';
import { InvoiceRentPicker } from '@/features/container-rent/InvoiceRentPicker';
import { rentDue, rentInvoiceLine, rentProblem } from '@/features/container-rent/rent';
import { useContainerRent } from '@/features/container-rent/use-container-rent';
import type { WaitingTime } from '@/features/waiting-time/waiting-time';
import { getStockholmDateKey } from '@/features/dispatch/dispatch-utils';

export default function NewInvoicePage() {
  const location = useLocation();
  return <InvoiceForm key={location.key} initial={invoiceSelection(location.search, location.state)} />;
}

function InvoiceForm({ initial }: { initial: InvoiceSelection }) {
  const navigate = useNavigate();
  const initialAssignments = initial.assignmentIds;
  const [step, setStep] = useState(initial.customerId && (initialAssignments.length || initial.rentalIds.length) ? 2 : 1);
  const [customerId, setCustomerId] = useState(initial.customerId);
  const [selectedAssignments, setSelectedAssignments] = useState<string[]>(initialAssignments);
  const [selectedRentals, setSelectedRentals] = useState<string[]>(initial.rentalIds);
  const today = getStockholmDateKey();
  const rentUntil = initial.rentUntil && initial.rentUntil < today ? initial.rentUntil : today;
  const [lines, setLines] = useState<PersistedInvoiceLine[]>([]);
  const [sourceLines, setSourceLines] = useState<PersistedInvoiceLine[]>([]);
  const [reference, setReference] = useState('');
  const [message, setMessage] = useState(initialAssignments.length ? 'Faktura skapad från slutfört uppdrag.' : '');
  const [invoiceDate, setInvoiceDate] = useState(getStockholmDateKey());
  const [dueDateOverride, setDueDateOverride] = useState<string | null>(null);
  const [invoiceNumberOverride, setInvoiceNumberOverride] = useState<number | null>(null);
  const [autoBuildPending, setAutoBuildPending] = useState(Boolean(initial.customerId && (initialAssignments.length || initial.rentalIds.length)));
  const [isBuilding, setIsBuilding] = useState(false);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [preparedSelection, setPreparedSelection] = useState('');
  const [zeroPricesApproved, setZeroPricesApproved] = useState(false);
  const buildRequest = useRef(0);
  useEffect(() => () => { buildRequest.current += 1; }, []);

  const customersQuery = useCustomers();
  const assignmentsQuery = useAssignments();
  const numberQuery = useNextInvoiceNumber();
  const settingsQuery = useSettings();
  const articlesQuery = useArticles();
  const rentQuery = useContainerRent();
  const pricesQuery = useCustomerPriceList(customerId || undefined);
  const { data: customers } = customersQuery;
  const { data: assignments } = assignmentsQuery;
  const { data: nextInvoiceNumber } = numberQuery;
  const { data: settings } = settingsQuery;
  const { data: articles } = articlesQuery;
  const { data: customerPrices } = pricesQuery;
  const createInvoice = useCreateReliableInvoice();
  const requiredQueries = [customersQuery, assignmentsQuery, numberQuery, settingsQuery, articlesQuery, ...(customerId ? [pricesQuery] : []), ...(initial.rentalIds.length ? [rentQuery] : [])];
  const dataReady = requiredQueries.every(query => query.isSuccess);
  const dataError = requiredQueries.some(query => query.isError);
  const retryData = () => { void Promise.allSettled(requiredQueries.filter(query => !query.isSuccess || query.isError).map(query => query.refetch())); };

  const customer = (customers ?? []).find(item => item.id === customerId);
  const uninvoicedAssignments = (assignments ?? []).filter(item =>
    item.customer_id === customerId && item.status === 'completed' && !item.invoiced,
  );
  // Rent that is ready: right customer, nights left to invoice and a price.
  const rents = useMemo(() => (rentQuery.data?.rentals ?? []).filter(rental => rental.customer_id === customerId).flatMap(rental => {
    const due = rentDue(rental, customer, rentQuery.data!.rates, rentUntil);
    return due && due.billableNights > 0 && !rentProblem(rental, due) ? [{ rental, due }] : [];
  }).sort((a, b) => (a.rental.container?.number ?? '').localeCompare(b.rental.container?.number ?? '', 'sv', { numeric: true })), [rentQuery.data, customer, customerId, rentUntil]);
  const invalidSelection = dataReady && customerId && (!customer || selectedAssignments.some(id => !uninvoicedAssignments.some(item => item.id === id)) || selectedRentals.some(id => !rents.some(item => item.rental.id === id)));
  const selectionKey = JSON.stringify([customerId, [...selectedAssignments].sort(), [...selectedRentals].sort()]);
  const isPrepared = preparedSelection === selectionKey;
  const missingSources = missingInvoiceSources(lines, sourceLines);
  const hasZeroPrices = lines.some(line => line.unitPrice === 0);

  const articlePrices = useMemo(() => {
    const prices = new Map<string, number>();
    (articles ?? []).forEach(article => prices.set(article.id, Number(article.default_price)));
    (customerPrices ?? []).forEach(price => prices.set(price.article_id, Number(price.price)));
    return prices;
  }, [articles, customerPrices]);

  const buildLines = useCallback(async () => {
    if (!dataReady || !customer || !(selectedAssignments.length || selectedRentals.length) || invalidSelection) return;
    if (isPrepared) { setStep(2); return; }
    const request = ++buildRequest.current;
    setIsBuilding(true);
    setBuildError(null);
    try {
      const sources: PersistedInvoiceLine[] = [];
      const added: PersistedInvoiceLine[] = [];
      const newIds = selectedAssignments.filter(id => !sourceLines.some(line => line.assignmentId === id));
      // Batch the selected jobs instead of one round trip per job.
      const [articleRows, waitRows] = await Promise.all([loadAssignmentArticles(newIds), loadWaitingTimes(newIds)]);
      if (request !== buildRequest.current) return;
      const articlesByAssignment = new Map<string, NonNullable<typeof articleRows>>();
      for (const article of articleRows ?? []) {
        const rows = articlesByAssignment.get(article.assignment_id) ?? [];
        rows.push(article);
        articlesByAssignment.set(article.assignment_id, rows);
      }
      const waitsByAssignment = new Map<string, WaitingTime[]>();
      for (const wait of waitRows) {
        if (!wait.ended_at) throw new Error('Väntetid pågår på ett valt uppdrag. Avsluta eller justera den under uppdraget innan du fakturerar.');
        waitsByAssignment.set(wait.assignment_id, [...(waitsByAssignment.get(wait.assignment_id) ?? []), wait]);
      }
      for (const assignmentId of selectedAssignments) {
        const existing = sourceLines.filter(line => line.assignmentId === assignmentId);
        if (existing.length) { sources.push(...existing); continue; }
        const assignment = (assignments ?? []).find(item => item.id === assignmentId);
        if (!assignment || assignment.customer_id !== customer.id || assignment.status !== 'completed' || assignment.invoiced) {
          throw new Error('Ett valt uppdrag kan inte faktureras. Kontrollera urvalet i steg 1.');
        }
        const built = assignmentInvoiceLines({ ...assignment, customer_reference: shipmentFromRow(assignment).customer_reference }, customer, articlesByAssignment.get(assignmentId) ?? [], articlePrices, waitsByAssignment.get(assignmentId) ?? []);
        sources.push(...built);
        added.push(...built);
      }
      if (request !== buildRequest.current) return;
      // Freeze new source rows once. Returning to selection keeps edits and free
      // rows; removing an assignment removes only that assignment's source rows.
      const rentLines = rents.filter(({ rental }) => selectedRentals.includes(rental.id) && !lines.some(line => line.containerRentalId === rental.id)).map(({ rental, due }) => rentInvoiceLine(rental, due));
      setLines([...lines.filter(line => (!line.assignmentId || selectedAssignments.includes(line.assignmentId)) && (!line.containerRentalId || selectedRentals.includes(line.containerRentalId))), ...added, ...rentLines]);
      const sharedReference = commonCustomerReference(selectedAssignments.map(id => shipmentFromRow((assignments ?? []).find(item => item.id === id)).customer_reference));
      if (sharedReference) setReference(current => current || sharedReference);
      setSourceLines(sources);
      setPreparedSelection(selectionKey);
      setZeroPricesApproved(false);
      setStep(2);
    } catch (error) {
      if (request === buildRequest.current) setBuildError(error instanceof Error ? error.message : 'Kunde inte hämta uppdragens artiklar. Försök igen.');
    } finally {
      if (request === buildRequest.current) setIsBuilding(false);
    }
  }, [dataReady, customer, selectedAssignments, selectedRentals, rents, invalidSelection, isPrepared, sourceLines, assignments, articlePrices, lines, selectionKey]);

  useEffect(() => {
    if (!autoBuildPending || !dataReady || invalidSelection) return;
    let cancelled = false;
    // Deferring the initial request also makes StrictMode's effect replay safe.
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setAutoBuildPending(false);
      void buildLines();
    });
    return () => { cancelled = true; };
  }, [autoBuildPending, dataReady, invalidSelection, buildLines]);

  const cancelBuild = () => {
    buildRequest.current += 1;
    setIsBuilding(false);
    setBuildError(null);
    setAutoBuildPending(false);
  };
  const changeCustomer = (value: string) => {
    cancelBuild();
    setCustomerId(value);
    setSelectedAssignments([]);
    setSelectedRentals([]);
    setLines([]);
    setSourceLines([]);
    setPreparedSelection('');
    setZeroPricesApproved(false);
  };
  const toggleAssignment = (id: string) => {
    cancelBuild();
    setSelectedAssignments(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
    setZeroPricesApproved(false);
  };
  const toggleRental = (id: string) => {
    cancelBuild();
    setSelectedRentals(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
    setZeroPricesApproved(false);
  };
  const updateLines = (next: PersistedInvoiceLine[]) => { setLines(next); setZeroPricesApproved(false); };
  const totals = invoiceLineTotals(lines);
  const invoiceNumber = invoiceNumberOverride ?? nextInvoiceNumber ?? '';
  const invoiceDateMs = Date.parse(invoiceDate);
  const dueDateMs = invoiceDateMs + Number(customer?.payment_terms_days ?? 30) * 86400000;
  const defaultDueDate = Number.isFinite(dueDateMs) && Number.isFinite(new Date(dueDateMs).getTime())
    ? new Date(dueDateMs).toISOString().slice(0, 10) : '';
  const dueDate = dueDateOverride ?? defaultDueDate;
  const isBasis = settings?.invoice_mode === 'basis';
  const canReview = dataReady && isPrepared && !isBuilding && !invalidSelection;

  const validateLines = (status: 'draft' | 'sent' = 'draft') => {
    if (!canReview || !customer) return 'Kontrollera kunden och uppdragsvalet i steg 1.';
    if (!isSwedishDate(invoiceDate) || !isSwedishDate(dueDate) || dueDate < invoiceDate) {
      return 'Ange giltiga datum. Förfallodatum får inte vara före fakturadatum.';
    }
    return invoiceLinesError(lines, sourceLines, selectedAssignments, zeroPricesApproved, status);
  };
  const preview = () => {
    const error = validateLines();
    if (error) return toast.error(error);
    setStep(3);
  };
  const submit = (status: 'draft' | 'sent') => {
    const error = validateLines(status);
    if (error) return toast.error(error);
    if (!Number.isInteger(invoiceNumber) || Number(invoiceNumber) <= 0) return toast.error('Ange ett giltigt fakturanummer.');
    createInvoice.mutate({
      invoice_number: Number(invoiceNumber), customer_id: customerId, assignment_ids: selectedAssignments, status,
      invoice_date: invoiceDate, due_date: dueDate, total_ex_vat: totals.totalExVat,
      vat_amount: totals.vatAmount, total_inc_vat: totals.totalIncVat,
      reference: reference || null, message: message || null,
      lines: lines.map(line => ({ ...line, amount: line.quantity * line.unitPrice })),
    }, { onSuccess: () => navigate('/admin/invoices') });
  };

  return (
    <AdminLayout title={isBasis ? 'Skapa fakturaunderlag' : 'Skapa faktura'}>
      <div className="max-w-5xl space-y-4">
        {initialAssignments.length > 0 && (
          <div className="rounded-xl border border-success/30 bg-success/10 p-4 text-success">
            <div className="flex gap-3"><Zap className="mt-0.5 h-5 w-5" /><div><p className="font-semibold">Snabbfakturering från uppdrag</p><p className="text-sm text-success">Kontrollera de frysta fakturaraderna innan du sparar.</p></div></div>
          </div>
        )}

        <Button variant="ghost" size="sm" onClick={() => { cancelBuild(); if (step > 1) setStep(step - 1); else navigate(-1); }}>
          <ArrowLeft className="mr-1 h-4 w-4" /> {step > 1 ? 'Föregående steg' : 'Tillbaka'}
        </Button>
        <div className="flex gap-2">{[1, 2, 3].map(item => <div key={item} className={`h-1.5 flex-1 rounded-full ${item <= step ? 'bg-primary' : 'bg-muted'}`} />)}</div>

        {dataError ? (
          <div role="alert" className="rounded-lg border border-destructive/30 p-4"><p>Kunde inte läsa kund-, artikel- eller fakturauppgifter.</p><Button variant="outline" className="mt-2" onClick={retryData}>Försök läsa uppgifterna igen</Button></div>
        ) : !dataReady && <p role="status">Hämtar kund, artiklar och aktuella priser…</p>}
        {invalidSelection && <div role="alert" className="rounded-lg border border-destructive/30 p-4"><p>Kunden, ett valt uppdrag eller en vald hyra går inte att fakturera. Det kan redan vara fakturerat eller tillhöra en annan kund.</p><Button variant="outline" className="mt-2" onClick={() => { cancelBuild(); setSelectedAssignments([]); setSelectedRentals([]); setPreparedSelection(''); setStep(1); }}>Välj på nytt</Button></div>}
        {isBuilding && <p role="status">Hämtar uppdragens artiklar och skapar fakturarader…</p>}
        {buildError && <div role="alert" className="rounded-lg border border-destructive/30 p-4"><p>{buildError}</p><Button variant="outline" className="mt-2" onClick={() => void buildLines()} disabled={!dataReady || isBuilding || Boolean(invalidSelection)}>Försök skapa rader igen</Button></div>}

        {step === 1 && (
          <Card><CardHeader><CardTitle>1. Kund och uppdrag</CardTitle></CardHeader><CardContent className="space-y-5">
            <Select value={customerId} onValueChange={changeCustomer}>
              <SelectTrigger aria-label="Kund" disabled={!customersQuery.isSuccess}><SelectValue placeholder="Välj kund" /></SelectTrigger>
              <SelectContent>{(customers ?? []).map(item => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
            </Select>

            {customerId && assignmentsQuery.isSuccess && (
              uninvoicedAssignments.length === 0 ? <p className="py-4 text-muted-foreground">Inga slutförda och ofakturerade uppdrag.</p> : (
                <Table><TableHeader><TableRow><TableHead className="w-10" /><TableHead>Datum</TableHead><TableHead>Uppdrag</TableHead><TableHead>Förare</TableHead><TableHead>Tid</TableHead></TableRow></TableHeader>
                  <TableBody>{uninvoicedAssignments.map(item => {
                    const hours = item.actual_start && item.actual_stop ? calculateDecimalHours(item.actual_start, item.actual_stop) : 0;
                    return <TableRow key={item.id}><TableCell><Checkbox aria-label={`Välj ${item.title}`} checked={selectedAssignments.includes(item.id)} onCheckedChange={() => toggleAssignment(item.id)} /></TableCell><TableCell>{item.actual_start ? formatSwedishDate(item.actual_start) : '–'}</TableCell><TableCell className="font-medium">{item.title}</TableCell><TableCell>{item.driver?.full_name}</TableCell><TableCell>{hours.toFixed(1)} h</TableCell></TableRow>;
                  })}</TableBody>
                </Table>
              )
            )}
            {customerId && rentQuery.isError && !rentQuery.data && <p role="alert" className="text-sm text-destructive">Containerhyran kunde inte hämtas. <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => void rentQuery.refetch()}>Försök igen</button></p>}
            <InvoiceRentPicker rents={rents} selected={selectedRentals} onToggle={toggleRental} />
            <Button disabled={!dataReady || !customer || !(selectedAssignments.length || selectedRentals.length) || isBuilding || Boolean(invalidSelection)} onClick={() => void buildLines()}>{isPrepared ? 'Fortsätt till fakturarader' : 'Skapa fakturarader'}</Button>
          </CardContent></Card>
        )}

        {step === 2 && canReview && (
          <Card><CardHeader><CardTitle>2. Fakturarader och villkor</CardTitle></CardHeader><CardContent className="space-y-6">
            {rents.length > selectedRentals.length && <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"><p className="text-sm">Kunden har containerhyra som inte är med på fakturan.</p><Button variant="outline" onClick={() => setStep(1)}>Välj hyra</Button></div>}
            <InvoiceLineEditor lines={lines} onChange={updateLines} articles={articles ?? []} articlePrices={articlePrices} />
            {missingSources.length > 0 && <div role="alert" className="rounded-lg border border-destructive/30 p-4"><p>{missingSources.length} uppdragsrad saknas. Alla artikelrader måste följa med när uppdraget faktureras. Ta bort hela uppdraget i steg 1 om det ska faktureras senare.</p><Button variant="outline" className="mt-2" onClick={() => updateLines([...lines, ...missingSources])}>Återställ borttagna uppdragsrader</Button></div>}
            {hasZeroPrices && <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 text-warning"><p className="mb-3 text-sm">En eller flera rader har 0 kr. Ett pris kan saknas. Fyll i rätt pris eller godkänn uttryckligen att dessa rader är kostnadsfria. En skickad faktura måste totalt överstiga 0 kr.</p><label className="flex items-center gap-2 text-sm"><Checkbox checked={zeroPricesApproved} onCheckedChange={checked => setZeroPricesApproved(checked === true)} />Jag har kontrollerat och godkänner samtliga rader med 0 kr</label></div>}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label>Fakturanummer</Label><Input type="number" value={invoiceNumber} onChange={event => setInvoiceNumberOverride(Number(event.target.value))} /></div>
              <div className="space-y-2"><Label htmlFor="invoice-date">Fakturadatum</Label><SwedishDateInput id="invoice-date" required type="date" value={invoiceDate} onValueChange={setInvoiceDate} /></div>
              <div className="space-y-2"><Label htmlFor="due-date">Förfallodatum</Label><SwedishDateInput id="due-date" required type="date" value={dueDate} onValueChange={setDueDateOverride} /></div>
              <div className="space-y-2"><Label htmlFor="invoice-reference">Er referens</Label><Input id="invoice-reference" value={reference} onChange={event => setReference(event.target.value)} /></div>
            </div>
            <div className="space-y-2"><Label>Meddelande</Label><Textarea value={message} onChange={event => setMessage(event.target.value)} /></div>
            <Button disabled={!lines.length || missingSources.length > 0 || (hasZeroPrices && !zeroPricesApproved)} onClick={preview}>Förhandsgranska</Button>
          </CardContent></Card>
        )}

        {step === 3 && canReview && (
          <Card><CardHeader><CardTitle>3. Förhandsgranska</CardTitle></CardHeader><CardContent className="space-y-5">
            <div className="rounded-lg border p-6">
              <div className="flex flex-wrap justify-between gap-6"><div><p className="text-lg font-bold">{settings?.company_name}</p><p className="text-sm text-muted-foreground">{settings?.address} {settings?.zip_city}</p></div><div className="sm:text-right"><p className="text-2xl font-bold text-primary">{isBasis ? 'FAKTURAUNDERLAG' : 'FAKTURA'}</p><p>Nr {invoiceNumber}</p><p>{invoiceDate} · förfaller {dueDate}</p></div></div>
              <div className="my-6"><p className="font-semibold">{customer?.name}</p><p className="text-sm text-muted-foreground">{customer?.invoice_address}</p></div>
              <Table><TableHeader><TableRow><TableHead>Beskrivning</TableHead><TableHead className="text-right">Antal</TableHead><TableHead className="text-right">À-pris</TableHead><TableHead className="text-right">Moms</TableHead><TableHead className="text-right">Belopp</TableHead></TableRow></TableHeader><TableBody>{lines.map(line => <TableRow key={line.id}><TableCell>{line.description}</TableCell><TableCell className="text-right">{line.quantity} {line.unit}</TableCell><TableCell className="text-right">{line.unitPrice.toLocaleString('sv-SE')} kr</TableCell><TableCell className="text-right">{line.vatRate}%</TableCell><TableCell className="text-right font-mono">{line.amount.toLocaleString('sv-SE')} kr</TableCell></TableRow>)}</TableBody></Table>
              <div className="mt-4 border-t pt-4 text-right"><p>Netto: {totals.totalExVat.toLocaleString('sv-SE')} kr</p><p>Moms: {totals.vatAmount.toLocaleString('sv-SE')} kr</p><p className="text-lg font-bold">Att betala: {totals.totalIncVat.toLocaleString('sv-SE')} kr</p></div>
            </div>
            <div className="flex flex-wrap gap-2"><Button onClick={() => submit('draft')} disabled={createInvoice.isPending}><FileText className="mr-1 h-4 w-4" /> Spara utkast</Button>{!isBasis && <Button variant="outline" onClick={() => submit('sent')} disabled={createInvoice.isPending}>Markera som skickad</Button>}</div>
          </CardContent></Card>
        )}
      </div>
    </AdminLayout>
  );
}
