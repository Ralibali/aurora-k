import { useState } from 'react';
import { AdminLayout } from '@/components/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAssignments, useDrivers, useCustomers, useInvoices, useSettings } from '@/hooks/useData';
import { ReportMonthPicker } from '@/features/reports/ReportMonthPicker';
import { IncompleteTimes } from '@/features/reports/IncompleteTimes';
import { reportPeriod, reportJobs, formatHours } from '@/features/reports/report-period';
import { getStockholmDateKey } from '@/features/dispatch/dispatch-utils';
import { workedHours } from '@/lib/salary-calculation';
import { ClipboardList, Clock, Building2, Receipt, FileText } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Skeleton } from '@/components/ui/skeleton';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useDemoMode } from '@/hooks/useDemoMode';
import { demoMonthlyStats } from '@/lib/demo-data';
import { WaitingTimeReport } from '@/features/waiting-time/WaitingTimeReport';

const COLORS = ['hsl(213, 52%, 25%)', 'hsl(142, 71%, 45%)', 'hsl(32, 95%, 55%)', 'hsl(0, 72%, 51%)'];

export default function AdminStatistics() {
  const [month, setMonth] = useState(() => getStockholmDateKey().slice(0, 7));

  const { data: assignments, isLoading: loadingA } = useAssignments();
  const { data: drivers } = useDrivers();
  const { data: customers } = useCustomers();
  const { data: invoices } = useInvoices();
  const { data: settings } = useSettings();
  const { enabled: demoEnabled } = useDemoMode();

  const period = reportPeriod('month', 0, new Date(`${month}-01T12:00:00Z`));
  const { timed, incomplete } = reportJobs(assignments ?? [], period);
  const completed = [...timed, ...incomplete];
  const totalHours = workedHours(timed);
  const activeCustomers = new Set(completed.map(a => a.customer_id)).size;

  const monthInvoices = (invoices ?? []).filter(i => i.invoice_date.startsWith(month));
  const invoicedAmount = monthInvoices.reduce((sum, i) => sum + i.total_inc_vat, 0);

  const hoursPerDriver = (drivers ?? []).map(d => ({
    name: d.full_name.split(' ')[0],
    fullName: d.full_name,
    timmar: workedHours(timed.filter(a => a.assigned_driver_id === d.id)),
    timedCount: timed.filter(a => a.assigned_driver_id === d.id).length,
    deliveries: completed.filter(a => a.assigned_driver_id === d.id).length,
  }));

  const deliveriesPerCustomer = (customers ?? []).map(c => ({
    name: c.name.length > 15 ? c.name.substring(0, 15) + '…' : c.name,
    fullName: c.name,
    value: completed.filter(a => a.customer_id === c.id).length,
  })).filter(c => c.value > 0);

  // Group deliveries per day of week
  const daysMap: Record<number, number> = {};
  completed.forEach(a => {
    const key = (a.actual_start && getStockholmDateKey(a.actual_start)) || (a.actual_stop && getStockholmDateKey(a.actual_stop)) || getStockholmDateKey(a.scheduled_start);
    const day = new Date(`${key}T12:00:00Z`).getUTCDay();
    daysMap[day] = (daysMap[day] || 0) + 1;
  });
  const dayNames = ['Sön', 'Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör'];
  const deliveriesPerDay = dayNames.map((name, i) => ({ day: name, antal: daysMap[i] || 0 }));

  const hasRealData = completed.length > 0;
  const useDemo = demoEnabled && !hasRealData;

  const displayCompleted = useDemo ? demoMonthlyStats.deliveries : completed.length;
  const displayHours = useDemo ? demoMonthlyStats.hours : totalHours;
  const displayCustomers = useDemo ? demoMonthlyStats.activeCustomers : activeCustomers;
  const displayInvoiced = useDemo ? demoMonthlyStats.invoiced : invoicedAmount;
  const displayPerDay = useDemo ? demoMonthlyStats.deliveriesPerDay : deliveriesPerDay;
  const displayPerDriver = useDemo ? demoMonthlyStats.hoursPerDriver : hoursPerDriver;
  const displayPerCustomer = useDemo ? demoMonthlyStats.deliveriesPerCustomer : deliveriesPerCustomer;

  const handleExportPdf = () => {
    const doc = new jsPDF();
    const monthLabel = period.label;
    const companyName = settings?.company_name || 'Företag';

    doc.setFontSize(18);
    doc.text(`Månadsrapport ${monthLabel}`, 14, 20);
    doc.setFontSize(11);
    doc.text(companyName, 14, 28);

    // Driver table
    doc.setFontSize(13);
    doc.text('Per förare', 14, 40);
    autoTable(doc, {
      startY: 44,
      head: [['Förare', 'Leveranser', 'Registrerad tid', 'Snittid']],
      body: hoursPerDriver.filter(d => d.deliveries > 0).map(d => [
        d.fullName ?? d.name,
        String(d.deliveries),
        formatHours(d.timmar),
        d.timedCount > 0 ? formatHours(d.timmar / d.timedCount) : '-',
      ]),
    });

    // Customer table
    const afterFirst = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 80;
    doc.setFontSize(13);
    doc.text('Per kund', 14, afterFirst + 10);
    autoTable(doc, {
      startY: afterFirst + 14,
      head: [['Kund', 'Leveranser']],
      body: deliveriesPerCustomer.map(c => [c.fullName ?? c.name, String(c.value)]),
    });

    // Footer
    const afterSecond = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 140;
    doc.setFontSize(12);
    doc.text(`Totalt fakturerat: ${invoicedAmount.toFixed(0)} kr`, 14, afterSecond + 14);

    doc.save(`manadsrapport-${month}.pdf`);
  };

  return (
    <AdminLayout title="Statistik" description="Analysera leveranser, körtider och intäkter">
      <div className="space-y-6 max-w-6xl">
        {useDemo && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-900/40 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
            Visar exempeldata för perioden. Slå av <strong>Exempeldata</strong> i headern när du vill se din riktiga statistik.
          </div>
        )}
        <p className="text-sm text-muted-foreground">
          Mätvärden för vald månad. Diagrammen uppdateras automatiskt när nya uppdrag slutförs och när tidrapporter sparas.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <ReportMonthPicker value={month} onChange={setMonth} />
          <Button variant="outline" size="sm" onClick={handleExportPdf}>
            <FileText className="h-4 w-4 mr-1" /> Exportera månadsrapport
          </Button>
        </div>

        {incomplete.length > 0 && <IncompleteTimes jobs={incomplete} />}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="stat-card">
            <div className="flex items-center gap-4">
              <div className="stat-card-icon bg-primary/10 text-primary"><ClipboardList className="h-5 w-5" /></div>
              <div>
                {loadingA ? <Skeleton className="h-8 w-12" /> : <p className="stat-card-value font-mono">{displayCompleted}</p>}
                <p className="stat-card-label">Leveranser</p>
              </div>
            </div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-4">
              <div className="stat-card-icon bg-success/10 text-success"><Clock className="h-5 w-5" /></div>
              <div>
                {loadingA ? <Skeleton className="h-8 w-12" /> : <p className="stat-card-value font-mono">{formatHours(displayHours)}</p>}
                <p className="stat-card-label">Registrerad tid</p>
              </div>
            </div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-4">
              <div className="stat-card-icon bg-warning/10 text-warning"><Building2 className="h-5 w-5" /></div>
              <div>
                {loadingA ? <Skeleton className="h-8 w-12" /> : <p className="stat-card-value font-mono">{displayCustomers}</p>}
                <p className="stat-card-label">Aktiva kunder</p>
              </div>
            </div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-4">
              <div className="stat-card-icon bg-info/10 text-info"><Receipt className="h-5 w-5" /></div>
              <div>
                {loadingA ? <Skeleton className="h-8 w-12" /> : <p className="stat-card-value font-mono">{displayInvoiced.toFixed(0)}</p>}
                <p className="stat-card-label">Fakturerat (kr)</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardContent className="pt-6">
              <h3 className="text-sm font-semibold mb-4">Leveranser per dag</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={displayPerDay}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 20%, 90%)" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="antal" fill="hsl(213, 52%, 25%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <h3 className="text-sm font-semibold mb-4">Timmar per förare</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={displayPerDriver} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 20%, 90%)" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={80} />
                  <Tooltip />
                  <Bar dataKey="timmar" fill="hsl(142, 71%, 45%)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <h3 className="text-sm font-semibold mb-4">Leveranser per kund</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={displayPerCustomer} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {displayPerCustomer.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent className="p-0">
            <div className="p-4 border-b"><h3 className="font-semibold">Förarstatistik</h3></div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Förare</TableHead>
                  <TableHead className="text-center">Leveranser</TableHead>
                  <TableHead className="text-center">Registrerad tid</TableHead>
                  <TableHead className="text-center">Snitt per leverans</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(drivers ?? []).map(d => {
                  const driverAssignments = completed.filter(a => a.assigned_driver_id === d.id);
                  const driverTimed = timed.filter(a => a.assigned_driver_id === d.id);
                  const dHours = workedHours(driverTimed);
                  const avg = driverTimed.length ? formatHours(dHours / driverTimed.length) : '–';
                  return (
                    <TableRow key={d.id}>
                      <TableCell className="font-medium">{d.full_name}</TableCell>
                      <TableCell className="text-center font-mono">{driverAssignments.length}</TableCell>
                      <TableCell className="text-center font-mono">{formatHours(dHours)}</TableCell>
                      <TableCell className="text-center font-mono">{avg}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        {!demoEnabled && <WaitingTimeReport month={month} assignments={assignments ?? []} customers={customers ?? []} />}
      </div>
    </AdminLayout>
  );
}
