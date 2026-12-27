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

// Fixed order, never repeated: customers after the fourth share a quiet grey.
const SLICES = ['bill', 'ask', 'plan', 'drive'].map(tone => `hsl(var(--chart-${tone}))`);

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
  const hoursFigure = formatHours(displayHours).match(/^([\d\s,]+) (h|min)$/);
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
          <div className="rounded-lg border border-warning/30 bg-warning/10 px-4 py-2.5 text-xs text-warning flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-warning motion-safe:animate-pulse" />
            <p>Du ser exempeldata för perioden. Välj <strong>Ta bort exempeldata</strong> högst upp för att se din egen statistik.</p>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="stat-card">
            <div className="flex items-center gap-4">
              <div className="stat-card-icon bg-primary/10 text-primary"><ClipboardList className="h-5 w-5" /></div>
              <div>
                {loadingA ? <Skeleton className="h-8 w-12" /> : <p className="stat-card-value">{displayCompleted}</p>}
                <p className="stat-card-label">Leveranser</p>
              </div>
            </div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-4">
              <div className="stat-card-icon bg-success/10 text-success"><Clock className="h-5 w-5" /></div>
              <div>
                {loadingA ? <Skeleton className="h-8 w-12" /> : <p className="stat-card-value whitespace-nowrap">{hoursFigure ? <>{hoursFigure[1]}<span> {hoursFigure[2]}</span></> : formatHours(displayHours)}</p>}
                <p className="stat-card-label">Registrerad tid</p>
              </div>
            </div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-4">
              <div className="stat-card-icon bg-warning/10 text-warning"><Building2 className="h-5 w-5" /></div>
              <div>
                {loadingA ? <Skeleton className="h-8 w-12" /> : <p className="stat-card-value">{displayCustomers}</p>}
                <p className="stat-card-label">Aktiva kunder</p>
              </div>
            </div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-4">
              <div className="stat-card-icon bg-info/10 text-info"><Receipt className="h-5 w-5" /></div>
              <div>
                {loadingA ? <Skeleton className="h-8 w-12" /> : <p className="stat-card-value">{Math.round(displayInvoiced).toLocaleString('sv-SE')}</p>}
                <p className="stat-card-label">Fakturerat (kr)</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
          <Card>
            <CardContent className="pt-6">
              <h3 className="text-sm font-semibold mb-4">Leveranser per dag</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={displayPerDay}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="day" tickLine={false} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={40} />
                  <Tooltip />
                  <Bar dataKey="antal" name="Leveranser" fill="hsl(var(--chart-bill))" maxBarSize={44} radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <h3 className="text-sm font-semibold mb-4">Timmar per förare</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={displayPerDriver} layout="vertical">
                  <CartesianGrid horizontal={false} />
                  <XAxis type="number" axisLine={false} tickLine={false} />
                  <YAxis dataKey="name" type="category" tickLine={false} width={80} />
                  <Tooltip />
                  <Bar dataKey="timmar" name="Timmar" fill="hsl(var(--chart-drive))" maxBarSize={32} radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <h3 className="text-sm font-semibold mb-4">Leveranser per kund</h3>
              {displayPerCustomer.length ? <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={displayPerCustomer} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius="64%" stroke="hsl(var(--card))" strokeWidth={3} label>
                    {displayPerCustomer.map((_, i) => <Cell key={i} fill={SLICES[i] ?? 'hsl(var(--muted-foreground) / .5)'} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer> : <p className="flex min-h-[250px] items-center justify-center text-center text-sm text-muted-foreground">Inga slutförda leveranser den här månaden.</p>}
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
