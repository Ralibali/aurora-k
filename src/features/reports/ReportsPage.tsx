import { useApprovals, useUpdateApproval } from '@/hooks/useAllFeatures';
import { useAuth } from '@/hooks/useAuth';
import { Link } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight, FileSpreadsheet, FileText } from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { toast } from 'sonner';
import { AdminLayout } from '@/components/AdminLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAssignments, useCustomers, useDriverCompensations, useDrivers } from '@/hooks/useData';
import { useObRates, usePerDiemRates } from '@/hooks/useNewFeatures';
import { computeSalary, workedHours, type SalaryPeriodMode } from '@/lib/salary-calculation';
import { formatStockholmTime, getStockholmDateKey } from '@/features/dispatch/dispatch-utils';
import { formatHours, reportDate, reportJobs, reportPeriod } from './report-period';
import { IncompleteTimes } from './IncompleteTimes';
import { breakMinutes, breaksByDay, stockholmMoment } from '@/features/breaks/breaks';
import { useBreaks } from '@/features/breaks/use-breaks';

type AssignmentRecord = NonNullable<ReturnType<typeof useAssignments>['data']>[number];

export default function ReportsPage() {
  const [viewMode, setViewMode] = useState<SalaryPeriodMode>('week');
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [driverFilter, setDriverFilter] = useState('all');
  const [customerFilter, setCustomerFilter] = useState('all');
  const assignmentQuery = useAssignments();
  const { data: assignments, isLoading: assignmentsLoading, isError: assignmentsError } = assignmentQuery;
  const approvalQuery = useApprovals();
  const updateApproval = useUpdateApproval();
  const { user } = useAuth();
  const [attesting,setAttesting] = useState(false);
  const driverQuery = useDrivers();
  const { data: drivers } = driverQuery;
  const { data: customers } = useCustomers();
  const compensationQuery = useDriverCompensations();
  const { data: compensations } = compensationQuery;
  const obRateQuery = useObRates();
  const { data: obRates } = obRateQuery;
  const perDiemQuery = usePerDiemRates();
  const { data: perDiemRates } = perDiemQuery;
  const { start, end, label: periodLabel } = reportPeriod(viewMode, viewMode === 'week' ? weekOffset : monthOffset);
  // One extra day covers a night shift that began on the last day of the period.
  const breaksQuery = useBreaks(stockholmMoment(start, '00:00').toISOString(), new Date(stockholmMoment(end, '00:00').getTime() + 2 * 86_400_000).toISOString());
  const payrollQueries = [assignmentQuery, driverQuery, compensationQuery, obRateQuery, perDiemQuery, breaksQuery];
  const payrollReady = payrollQueries.every(query => query.isSuccess);
  const payrollFailed = payrollQueries.some(query => query.isError);
  const payrollFetching = payrollQueries.some(query => query.isFetching);
  const retryPayroll = () => { payrollQueries.forEach(query => { void query.refetch(); }); };

  const { timed: periodAssignments, incomplete } = useMemo(() => reportJobs((assignments ?? [])
    .filter(item => (driverFilter === 'all' || item.assigned_driver_id === driverFilter)
      && (customerFilter === 'all' || item.customer_id === customerFilter)), { start, end }),
    [assignments, customerFilter, driverFilter, end, start]);

  const visibleDrivers = driverFilter === 'all' ? (drivers ?? []) : (drivers ?? []).filter(driver => driver.id === driverFilter);
  const visibleCompensations = driverFilter === 'all' ? (compensations ?? []) : (compensations ?? []).filter(item => item.driver_id === driverFilter);
  const salary = computeSalary(
    periodAssignments,
    visibleDrivers,
    visibleCompensations,
    obRates ?? [],
    perDiemRates ?? [],
    viewMode,
  );
  const totalHours = workedHours(periodAssignments);
  const daily = new Map<string, {driver: string; date: string; jobs: AssignmentRecord[]}>();
  periodAssignments.forEach(a=>{const date=getStockholmDateKey(a.actual_start!);const key=`${a.assigned_driver_id}:${date}`;const row=daily.get(key)||{driver:a.driver?.full_name||'Förare',date,jobs:[]};row.jobs.push(a);daily.set(key,row);});
  const dayBreaks = breaksByDay(breaksQuery.data ?? [], new Map(Array.from(daily, ([key, row]) => [key, {
    driverId: row.jobs[0].assigned_driver_id ?? '', date: row.date, start: row.jobs[0].actual_start!,
    stop: row.jobs.map(a => a.actual_stop!).reduce((last, stop) => Date.parse(stop) > Date.parse(last) ? stop : last),
  }])));
  const pendingApprovals=(approvalQuery.data||[]).filter(a=>a.status==='pending' && periodAssignments.some(job=>job.id===a.assignment_id));
  const attestAll=async()=>{if(attesting||!user)return;setAttesting(true);try{for(const a of pendingApprovals) await updateApproval.mutateAsync({id:a.id,status:'approved',approved_by:user.id});}catch{toast.error('Alla rader kunde inte attesteras. Kontrollera status och försök igen.');}finally{setAttesting(false);}};

  const exportExcel = () => {
    if (!payrollReady) return;
    const workbook = XLSX.utils.book_new();
    const timeRows = periodAssignments.map(item => ({
      Förare: item.driver?.full_name ?? '',
      Datum: reportDate(item.actual_start),
      Kund: item.customer?.name ?? '',
      Uppdrag: item.title,
      Start: formatStockholmTime(item.actual_start),
      Stopp: formatStockholmTime(item.actual_stop),
      Timmar: workedHours([item]),
    }));
    const salaryRows = salary.rows.map(row => ({
      Förare: row.name,
      Ersättningstyp: row.payType,
      Timmar: row.hours,
      Uppdrag: row.assignments,
      Grundlön: Number(row.grossPay.toFixed(2)),
      OB: Number(row.obTotal.toFixed(2)),
      Traktamente: Number(row.perDiemTot.toFixed(2)),
      Totalt: Number(row.total.toFixed(2)),
      Skattetabell: row.taxTable,
    }));
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(timeRows), 'Tidrapport');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(salaryRows), 'Löneunderlag');
    const shiftBreaks = new Set(Array.from(dayBreaks.values()).flat());
    const breakRows = (breaksQuery.data ?? [])
      .filter(rest => (driverFilter === 'all' || rest.driver_id === driverFilter)
        && (shiftBreaks.has(rest) || (getStockholmDateKey(rest.started_at) >= start && getStockholmDateKey(rest.started_at) <= end)))
      .map(rest => ({
        Förare: drivers?.find(driver => driver.id === rest.driver_id)?.full_name ?? '',
        Datum: reportDate(rest.started_at),
        Började: formatStockholmTime(rest.started_at),
        Slutade: rest.ended_at ? formatStockholmTime(rest.ended_at) : 'Pågår',
        Minuter: breakMinutes(rest),
      }));
    if (breakRows.length) XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(breakRows), 'Raster');
    XLSX.writeFile(workbook, `rapporter-${start}.xlsx`);
    toast.success('Excel exporterad');
  };

  const exportPdf = () => {
    if (!payrollReady) return;
    const document = new jsPDF({ unit: 'mm', format: 'a4' });
    document.setFontSize(16);
    document.text('Tid- och lönerapport', 20, 20);
    document.setFontSize(10);
    document.text(periodLabel, 20, 27);
    autoTable(document, {
      startY: 34,
      head: [['Förare', 'Datum', 'Uppdrag', 'Start', 'Stopp', 'Tid']],
      body: periodAssignments.map(item => [
        item.driver?.full_name ?? '',
        reportDate(item.actual_start),
        item.title,
        formatStockholmTime(item.actual_start),
        formatStockholmTime(item.actual_stop),
        formatHours(workedHours([item])),
      ]),
      styles: { fontSize: 8 },
    });
    const y = ((document as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 80) + 10;
    document.setFontSize(13);
    document.text('Löneunderlag', 20, y);
    autoTable(document, {
      startY: y + 5,
      head: [['Förare', 'Grundlön', 'OB', 'Traktamente', 'Totalt']],
      body: salary.rows.map(row => [row.name, `${Math.round(row.grossPay)} kr`, `${Math.round(row.obTotal)} kr`, `${Math.round(row.perDiemTot)} kr`, `${Math.round(row.total)} kr`]),
      styles: { fontSize: 8 },
    });
    document.save(`rapporter-${start}.pdf`);
    toast.success('PDF exporterad');
  };

  return (
    <AdminLayout title="Tidrapporter" description="Registrerad tid, OB, traktamente och preliminärt löneunderlag">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <Tabs value={viewMode} onValueChange={value => setViewMode(value as SalaryPeriodMode)}><TabsList><TabsTrigger value="week"><CalendarDays className="mr-1 h-4 w-4" /> Vecka</TabsTrigger><TabsTrigger value="month"><CalendarRange className="mr-1 h-4 w-4" /> Månad</TabsTrigger></TabsList></Tabs>
          <div className="flex w-full min-w-0 items-center rounded-lg border bg-card sm:w-auto"><button aria-label="Föregående period" className="p-2" onClick={() => viewMode === 'week' ? setWeekOffset(value => value - 1) : setMonthOffset(value => value - 1)}><ChevronLeft className="h-4 w-4" /></button><span className="min-w-0 flex-1 px-2 py-2 text-center text-sm font-medium sm:min-w-[190px]">{periodLabel}</span><button aria-label="Nästa period" className="p-2" onClick={() => viewMode === 'week' ? setWeekOffset(value => value + 1) : setMonthOffset(value => value + 1)}><ChevronRight className="h-4 w-4" /></button></div>
          <Select value={driverFilter} onValueChange={setDriverFilter}><SelectTrigger aria-label="Filtrera förare" className="w-full sm:w-[180px]"><SelectValue placeholder="Förare" /></SelectTrigger><SelectContent><SelectItem value="all">Alla förare</SelectItem>{(drivers ?? []).map(driver => <SelectItem key={driver.id} value={driver.id}>{driver.full_name}</SelectItem>)}</SelectContent></Select>
          <Select value={customerFilter} onValueChange={setCustomerFilter}><SelectTrigger aria-label="Filtrera kund" className="w-full sm:w-[180px]"><SelectValue placeholder="Kund" /></SelectTrigger><SelectContent><SelectItem value="all">Alla kunder</SelectItem>{(customers ?? []).map(customer => <SelectItem key={customer.id} value={customer.id}>{customer.name}</SelectItem>)}</SelectContent></Select>
          <div className="ml-auto flex gap-2"><Button variant="outline" disabled={!payrollReady} onClick={exportPdf}><FileText className="mr-1 h-4 w-4" /> PDF</Button><Button variant="outline" disabled={!payrollReady} onClick={exportExcel}><FileSpreadsheet className="mr-1 h-4 w-4" /> Excel</Button></div>
        </div>
        {!payrollReady && <div role={payrollFailed ? 'alert' : 'status'} className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-4 text-sm"><p className="min-w-0 flex-1">{payrollFailed ? 'Löneunderlaget är inte komplett. Alla uppgifter måste hämtas före export.' : 'Hämtar uppgifterna till löneunderlaget…'}</p>{payrollFailed && <Button variant="outline" disabled={payrollFetching} onClick={retryPayroll}>Försök igen</Button>}</div>}

        {!assignmentsError && !assignmentsLoading && incomplete.length > 0 && <IncompleteTimes jobs={incomplete} />}
        <section className="overflow-hidden rounded-2xl border"><div className="flex flex-wrap items-center justify-between gap-3 border-b p-5"><h2 className="text-lg">Tid per förare och dag</h2><Button disabled={attesting || approvalQuery.isLoading || !pendingApprovals.length} onClick={()=>void attestAll()}>{attesting ? 'Attesterar…' : 'Attestera alla'}{pendingApprovals.length ? ` (${pendingApprovals.length})` : ''}</Button></div>
          {assignmentsError || approvalQuery.isError ? <p role="alert" className="p-5 text-sm">Alla tidsuppgifter kunde inte hämtas. <Link className="underline" to="/admin/approvals">Öppna attestering</Link></p> : assignmentsLoading ? <p role="status" className="p-5">Hämtar tidrapporter…</p> : <Table><TableHeader><TableRow><TableHead>Förare</TableHead><TableHead>Dag</TableHead><TableHead>In</TableHead><TableHead>Ut</TableHead><TableHead>Rast</TableHead><TableHead className="text-right">Totalt</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>{Array.from(daily.entries()).map(([key,row])=>{
            const entries=(approvalQuery.data||[]).filter(a=>row.jobs.some(job=>job.id===a.assignment_id));const approved=entries.length===row.jobs.length&&entries.every(a=>a.status==='approved');const pending=entries.some(a=>a.status==='pending');const rejected=entries.some(a=>a.status==='rejected');const starts=row.jobs.map(a=>a.actual_start!);const stops=row.jobs.map(a=>a.actual_stop!).sort((a,b)=>Date.parse(a)-Date.parse(b));
            return <TableRow key={key}><TableCell className="font-medium">{row.driver}</TableCell><TableCell>{row.date}</TableCell><TableCell>{formatStockholmTime(starts[0])}</TableCell><TableCell>{formatStockholmTime(stops[stops.length-1])}</TableCell><TableCell>{dayBreaks.has(key) ? <>{dayBreaks.get(key)!.reduce((sum,rest)=>sum+breakMinutes(rest),0)} min{dayBreaks.get(key)!.map(rest=><span key={rest.id} className="block whitespace-nowrap text-xs text-muted-foreground">{formatStockholmTime(rest.started_at)}–{rest.ended_at ? formatStockholmTime(rest.ended_at) : 'pågår'}</span>)}</> : <span className="text-muted-foreground">{breaksQuery.isError ? 'Kunde inte hämtas' : 'Ej registrerad'}</span>}</TableCell><TableCell className="text-right">{formatHours(workedHours(row.jobs))}</TableCell><TableCell><span className="admin-status" data-tone={approved?'green':rejected?'red':pending?'orange':'gray'}>{approved?'Attesterad':rejected?'Avslagen':pending?'Väntar':'Ej begärd'}</span></TableCell></TableRow>;
          })}{!daily.size&&<TableRow><TableCell colSpan={7} className="py-10 text-center"><p>{incomplete.length ? 'Inga uppdrag med både körstart och giltigt stopp.' : 'Ingen rapporterad tid under perioden.'}</p><Button className="mt-4" variant="outline" asChild><Link to="/admin/assignments">Visa uppdrag</Link></Button></TableCell></TableRow>}</TableBody></Table>}
         <p className="border-t p-4 text-xs text-muted-foreground">In och ut visar första körstart och sista stopp i svensk tid. Totalt summerar registrerad uppdragstid. Raster som föraren har registrerat dras inte av. Kontrollera tider och atteststatus före lönekörning.</p>
        </section>
        {payrollReady && <details><summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">Löneunderlag och uppdragsdetaljer</summary><div className="space-y-6 pt-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Registrerad uppdragstid</p><p className="mt-1 text-2xl font-bold">{formatHours(totalHours)}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Grundlön</p><p className="mt-1 text-2xl font-bold">{Math.round(salary.totalGross).toLocaleString('sv-SE')} kr</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">OB</p><p className="mt-1 text-2xl font-bold">{Math.round(salary.totalOb).toLocaleString('sv-SE')} kr</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Traktamente</p><p className="mt-1 text-2xl font-bold">{Math.round(salary.totalPerDiem).toLocaleString('sv-SE')} kr</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Totalt löneunderlag</p><p className="mt-1 text-2xl font-bold">{Math.round(salary.grandTotal).toLocaleString('sv-SE')} kr</p></CardContent></Card>
        </div>

        <Card><CardHeader><CardTitle className="text-base">Löneunderlag per förare</CardTitle></CardHeader><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Förare</TableHead><TableHead>Ersättning</TableHead><TableHead className="text-right">Tid</TableHead><TableHead className="text-right">Grundlön</TableHead><TableHead className="text-right">OB</TableHead><TableHead className="text-right">Traktamente</TableHead><TableHead className="text-right">Totalt</TableHead></TableRow></TableHeader><TableBody>{salary.rows.length === 0 && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">Ingen lönedata för perioden</TableCell></TableRow>}{salary.rows.map(row => <TableRow key={row.driverId}><TableCell className="font-medium">{row.name}</TableCell><TableCell>{row.payType}</TableCell><TableCell className="text-right">{formatHours(row.hours)}</TableCell><TableCell className="text-right">{Math.round(row.grossPay).toLocaleString('sv-SE')} kr</TableCell><TableCell className="text-right">{Math.round(row.obTotal).toLocaleString('sv-SE')} kr</TableCell><TableCell className="text-right">{Math.round(row.perDiemTot).toLocaleString('sv-SE')} kr</TableCell><TableCell className="text-right font-bold">{Math.round(row.total).toLocaleString('sv-SE')} kr</TableCell></TableRow>)}</TableBody></Table></CardContent></Card>

        <Card><CardHeader><CardTitle className="text-base">Rapporterade uppdrag</CardTitle></CardHeader><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Datum</TableHead><TableHead>Förare</TableHead><TableHead>Kund</TableHead><TableHead>Uppdrag</TableHead><TableHead>Start–stopp</TableHead><TableHead className="text-right">Tid</TableHead></TableRow></TableHeader><TableBody>{periodAssignments.length === 0 && <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">Inga slutförda uppdrag med giltiga tider</TableCell></TableRow>}{periodAssignments.map(item => <TableRow key={item.id}><TableCell>{reportDate(item.actual_start)}</TableCell><TableCell>{item.driver?.full_name}</TableCell><TableCell>{item.customer?.name}</TableCell><TableCell>{item.title}</TableCell><TableCell>{formatStockholmTime(item.actual_start)}–{formatStockholmTime(item.actual_stop)}</TableCell><TableCell className="text-right">{formatHours(workedHours([item]))}</TableCell></TableRow>)}</TableBody></Table></CardContent></Card>
        </div></details>}
      </div>
    </AdminLayout>
  );
}
