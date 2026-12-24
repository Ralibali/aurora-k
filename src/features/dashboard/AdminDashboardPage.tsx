import { useAuth } from '@/hooks/useAuth';
import { useApprovals } from '@/hooks/useAllFeatures';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertTriangle, ArrowRight, CalendarDays, CheckCheck, Clock3, Inbox, MapPin, RefreshCw, Truck, UserRound, Users, Wallet } from 'lucide-react';
import { AdminLayout } from '@/components/AdminLayout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { AttentionQueue } from '@/features/dashboard/AttentionQueue';
import { buildAttentionItems } from '@/features/dashboard/attention-items';
import { formatStockholmLongDate, formatStockholmTime, getStockholmDateKey, matchesDispatchFilter } from '@/features/dispatch/dispatch-utils';
import { useAssignments, useDrivers, useInvoices } from '@/hooks/useData';
import { useDemoMode } from '@/hooks/useDemoMode';
import { demoAssignments, demoDrivers, demoInvoices, type DemoAssignment } from '@/lib/demo-data';
import { calculateDecimalHours } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useAssignmentDeviations } from '@/lib/assignment-deviations';
import { useRunningWaits } from '@/features/waiting-time/use-waiting-times';

type AssignmentRow = NonNullable<ReturnType<typeof useAssignments>['data']>[number];
type ActivityItem = { key: string; title: string; driver: string; timestamp: string; completed: boolean; assignmentId: string };

const demoRows = demoAssignments.map(item => ({
  ...item,
  assigned_driver_id: item.assigned_driver_id ?? demoDrivers.find(driver => driver.full_name === item.driver?.full_name)?.id ?? null,
}));

function Kpi({ icon: Icon, value, label, detail, href, loading, tone, warning = false }: {
  icon: typeof Truck;
  value: string | number;
  label: string;
  detail: string;
  href: string;
  loading: boolean;
  tone?: 'plan' | 'drive' | 'bill';
  warning?: boolean;
}) {
  return (
    <Link to={href} className="group rounded-[28px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
      <Card className={cn('admin-kpi h-full transition-colors group-hover:bg-muted/50', tone && `tone-${tone}`)}>
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <span className={cn('admin-kpi-icon', warning ? 'text-warning' : 'text-muted-foreground')}><Icon className="h-4 w-4" /></span>
        </div>
        {loading ? <Skeleton className="mt-2 h-9 w-16" /> : <p className="admin-kpi-value" data-long={String(value).length > 4 || undefined}>{value}</p>}
        <p className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">{detail}<ArrowRight className="h-3.5 w-3.5 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" /></p>
      </Card>
    </Link>
  );
}

export default function AdminDashboardPage() {
  const { enabled: demoOn } = useDemoMode();
  const { user } = useAuth();
  const approvalQuery = useApprovals();
  const assignmentQuery = useAssignments();
  const driverQuery = useDrivers();
  const invoiceQuery = useInvoices();
  const deviationQuery = useAssignmentDeviations();
  const runningWaitsQuery = useRunningWaits();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const assignments = useMemo<(DemoAssignment | AssignmentRow)[]>(
    () => demoOn ? demoRows : assignmentQuery.data ?? [],
    [demoOn, assignmentQuery.data],
  );
  const drivers = demoOn ? demoDrivers : driverQuery.data ?? [];
  const today = getStockholmDateKey(now);
  const todayHref = `/admin/assignments?date=${today}`;
  const loading = !demoOn && assignmentQuery.isLoading;
  const failed = !demoOn && assignmentQuery.isError;
  const refreshing = !demoOn && (assignmentQuery.isFetching || driverQuery.isFetching || invoiceQuery.isFetching || deviationQuery.isFetching || approvalQuery.isFetching || runningWaitsQuery.isFetching);
  const incomplete = !demoOn && (assignmentQuery.isError || invoiceQuery.isError || deviationQuery.isError || runningWaitsQuery.isError || approvalQuery.isError);
  const todayAssignments = useMemo(() => assignments.filter(item => getStockholmDateKey(item.scheduled_start) === today), [assignments, today]);
  const attentionItems = buildAttentionItems(assignments, demoOn ? demoInvoices : invoiceQuery.data ?? [], now, { openDeviations: demoOn ? [] : deviationQuery.data, deviationsAvailable: demoOn || deviationQuery.isSuccess, runningWaits: demoOn ? [] : runningWaitsQuery.data ?? [] });
  const pendingApprovals = demoOn ? [] : (approvalQuery.data ?? []).filter(item => item.status === 'pending');
  if (pendingApprovals.length) attentionItems.push({ id: 'approvals', tone: 'amber', title: 'Tid att attestera', description: 'Utförda uppdrag väntar på ditt godkännande.', count: pendingApprovals.length, href: '/admin/approvals', action: 'Granska' });
  const activeCount = todayAssignments.filter(item => item.status === 'active').length;
  const completedCount = todayAssignments.filter(item => item.status === 'completed').length;
  const notStartedCount = todayAssignments.filter(item => ['pending', 'unassigned'].includes(item.status)).length;
  const assignedPlannedCount = todayAssignments.filter(item => matchesDispatchFilter(item, 'pending', now)).length;
  const delayedCount = todayAssignments.filter(item => item.status === 'delayed').length;
  const dayTotal = todayAssignments.filter(item => item.status !== 'cancelled').length;
  const completionPercent = dayTotal ? Math.round(completedCount / dayTotal * 100) : 0;
  const weekStart = new Date(`${today}T12:00:00Z`);
  weekStart.setUTCDate(weekStart.getUTCDate() - 6);
  const weekStartKey = getStockholmDateKey(weekStart);
  const reportedHours = assignments.filter(item => item.status === 'completed' && item.actual_start && item.actual_stop && getStockholmDateKey(item.actual_stop) >= weekStartKey && getStockholmDateKey(item.actual_stop) <= today)
    .reduce((sum, item) => sum + Math.max(0, calculateDecimalHours(item.actual_start!, item.actual_stop!)), 0);
  const invoiceable = assignments.filter(item => item.status === 'completed' && !item.invoiced)
    .reduce((sum, item) => {
      const hours = item.actual_start && item.actual_stop ? Math.max(0, calculateDecimalHours(item.actual_start, item.actual_stop)) : 0;
      if (Number(item.cost ?? 0) > 0) return sum + Number(item.cost);
      if (item.customer?.pricing_type === 'per_delivery') return sum + Number(item.customer.price_per_delivery ?? 0);
      if (item.customer?.pricing_type === 'per_hour') return sum + hours * Number(item.customer.price_per_hour ?? 0);
      return sum;
    }, 0);
  const availableDrivers = drivers.filter(item => item.is_available).length;
  const todaysJobs = [...todayAssignments].sort((a, b) => a.scheduled_start.localeCompare(b.scheduled_start));
  const activity = assignments.flatMap(item => {
    const rows: ActivityItem[] = [];
    if (item.actual_start && getStockholmDateKey(item.actual_start) === today) rows.push({ key: `${item.id}-start`, title: item.title, driver: item.driver?.full_name ?? 'Förare', timestamp: item.actual_start, completed: false, assignmentId: item.id });
    if (item.actual_stop && getStockholmDateKey(item.actual_stop) === today) rows.push({ key: `${item.id}-stop`, title: item.title, driver: item.driver?.full_name ?? 'Förare', timestamp: item.actual_stop, completed: true, assignmentId: item.id });
    return rows;
  }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 6);
  const refresh = () => {
    void assignmentQuery.refetch();
    void driverQuery.refetch();
    void invoiceQuery.refetch();
    void deviationQuery.refetch();
    void approvalQuery.refetch();
    void runningWaitsQuery.refetch();
    setNow(new Date());
  };

  return (
    <AdminLayout title="Översikt">
      <div className="space-y-6">
        <section className="admin-greeting flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-sm text-muted-foreground">{formatStockholmLongDate(now)}</p>
            <h2>Hej, {user?.user_metadata?.full_name?.split(' ')[0] || 'där'}.</h2>
            {demoOn && <p className="mt-2 text-sm text-muted-foreground">Du tittar på exempeldata.</p>}
          </div>
          <Button variant="outline" asChild><Link to="/admin/calendar"><CalendarDays className="mr-2 h-4 w-4" />Öppna kalendern</Link></Button>
        </section>

        {(incomplete || (!demoOn && driverQuery.isError)) && (
          <Card role="alert" className="flex flex-wrap items-center gap-3 border-destructive/30 p-4 shadow-none">
            <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />
            <p className="flex-1 text-sm">{failed ? 'Uppdragen kunde inte hämtas.' : 'En del uppgifter kunde inte hämtas. Översikten är inte komplett.'}</p>
            <Button variant="outline" size="sm" onClick={refresh} disabled={refreshing}>Försök igen</Button>
          </Card>
        )}

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Kpi icon={Truck} value={failed ? '–' : activeCount} tone="drive" label="Pågående" detail="Uppdrag just nu" href={`${todayHref}&filter=active`} loading={loading} />
          <Kpi icon={CalendarDays} value={failed ? '–' : assignedPlannedCount} tone="plan" label="Planerade idag" detail="Tilldelade, kvar att starta" href={`${todayHref}&filter=pending`} loading={loading} />
          <Kpi icon={Users} value={!demoOn && driverQuery.isError ? '–' : availableDrivers} label="Lediga förare" detail="Markerade som tillgängliga" href="/admin/drivers" loading={!demoOn && driverQuery.isLoading} />
          <Kpi icon={Wallet} value={failed ? '–' : invoiceable.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} tone="bill" label="Att fakturera (kr)" detail="Slutförda, ej fakturerade" href="/admin/invoice-basis" loading={loading} />
        </div>

        <div className="admin-overview-grid">
          <Card className="admin-dashboard-card min-w-0 overflow-hidden shadow-none">
            <div className="admin-section-heading flex flex-wrap items-center justify-between gap-3 border-b p-4 sm:p-5">
              <div className="flex items-center gap-2.5"><h2 className="font-semibold">Dagens uppdrag</h2>{!loading && !failed && <span className="rounded-md bg-muted px-2 py-1 text-xs tabular-nums text-muted-foreground">{todaysJobs.length}</span>}</div>
              <Button variant="ghost" size="sm" asChild><Link to={todayHref}>Visa alla <ArrowRight className="ml-1.5 h-4 w-4" /></Link></Button>
            </div>
            {loading ? <div className="space-y-4 p-5" aria-label="Laddar dagens transporter">{[0, 1, 2].map(index => <Skeleton key={index} className="h-16" />)}</div> : failed ? <p className="p-6 text-sm text-muted-foreground">Transporterna visas när uppgifterna har hämtats.</p> : todaysJobs.length === 0 ? (
              <div className="flex flex-col items-center px-5 py-14 text-center">
                <Inbox className="h-7 w-7 text-muted-foreground" />
                <h3 className="mt-4 text-base font-semibold">Inga uppdrag planerade idag</h3>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">Lägg till dagens första transport eller planera framåt i kalendern.</p>
                <Button asChild className="mt-5"><Link to="/admin/assignments/new">Skapa uppdrag <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
              </div>
            ) : (
              <div className="divide-y">
                {todaysJobs.slice(0, 8).map(item => (
                  <Link key={item.id} to={demoOn ? todayHref : `/admin/assignments/${item.id}`} className="admin-today-row group flex items-start gap-3 p-4 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5">
                    <div className="w-12 shrink-0 pt-0.5"><p className="text-sm font-semibold tabular-nums">{formatStockholmTime(item.scheduled_start)}</p><p className="mt-1 text-xs text-muted-foreground">Start</p></div>
                    <div className="min-w-0 flex-1 border-l pl-3">
                      <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold group-hover:text-primary">{item.title}</p><StatusBadge status={matchesDispatchFilter(item, 'unassigned', now) ? 'unassigned' : item.status} /></div>
                      <p className="mt-1 text-xs text-muted-foreground">{item.customer?.name ?? 'Ingen kund angiven'}</p>
                      {(item.pickup_address || item.delivery_address || item.address) && <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{[item.pickup_address, item.delivery_address].filter(Boolean).join(' → ') || item.address}</span></p>}
                      <p className={cn('mt-2 flex items-center gap-1.5 text-xs', !item.driver?.full_name && matchesDispatchFilter(item, 'unassigned', now) ? 'font-medium text-warning' : 'text-muted-foreground')}><UserRound className="h-3.5 w-3.5" />{item.driver?.full_name ?? (matchesDispatchFilter(item, 'unassigned', now) ? 'Väntar på förare' : 'Ingen förare tilldelad')}</p>
                    </div>
                  </Link>
                ))}
                {todaysJobs.length > 8 && <Button variant="ghost" className="w-full rounded-none" asChild><Link to={todayHref}>Visa ytterligare {todaysJobs.length - 8} transporter <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>}
              </div>
            )}
          </Card>

          <aside className="admin-overview-aside min-w-0 space-y-5" aria-label="Åtgärder, framsteg och aktivitet">
            <AttentionQueue items={attentionItems} loading={loading || (!demoOn && (invoiceQuery.isLoading || deviationQuery.isLoading || approvalQuery.isLoading || runningWaitsQuery.isLoading))} incomplete={incomplete} />
            <Card className="admin-dashboard-card p-5 shadow-none">
              <h2 className="text-sm font-semibold">Dagens framsteg</h2>
              {loading ? <Skeleton className="mt-4 h-20" /> : failed ? <p className="mt-3 text-sm text-muted-foreground">Väntar på uppdragsdata.</p> : (
                <>
                  <div className="mt-5 flex items-end justify-between gap-2"><span className="admin-day-percentage text-4xl font-semibold tabular-nums">{completionPercent}<span className="ml-0.5 text-2xl text-muted-foreground">%</span></span><p className="pb-1 text-xs text-muted-foreground">{completedCount} av {dayTotal} slutförda</p></div>
                  <div role="progressbar" aria-label="Slutförda transporter idag" aria-valuenow={completionPercent} aria-valuemin={0} aria-valuemax={100} className="mt-4 h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-[hsl(var(--bill))] transition-all" style={{ width: `${completionPercent}%` }} /></div>
                  <dl className="mt-5 grid grid-cols-3 gap-3 border-t pt-4"><div><dt className="text-xs text-muted-foreground">Ej startade</dt><dd className="mt-1 text-lg font-medium tabular-nums">{notStartedCount}</dd></div><div><dt className="text-xs text-muted-foreground">Pågående</dt><dd className="mt-1 text-lg font-medium tabular-nums">{activeCount}</dd></div><div><dt className="text-xs text-muted-foreground">Försenade</dt><dd className={cn('mt-1 text-lg font-medium tabular-nums', delayedCount > 0 && 'text-destructive')}>{delayedCount}</dd></div></dl>
                </>
              )}
              <Link to="/admin/reports" className="mt-5 flex min-h-11 items-center gap-2 border-t pt-4 text-xs text-muted-foreground hover:text-primary"><Clock3 className="h-4 w-4 shrink-0" /><span className="flex-1">Senaste 7 dagarna</span><strong className="font-medium text-foreground">{loading || failed ? '–' : `${reportedHours.toLocaleString('sv-SE', { maximumFractionDigits: 1 })} h`}</strong><ArrowRight className="h-3.5 w-3.5" /></Link>
            </Card>
            <Card className="admin-dashboard-card overflow-hidden shadow-none">
              <div className="flex items-center gap-2 border-b p-4"><Activity className="h-4 w-4 text-muted-foreground" /><h2 className="text-sm font-semibold">Senaste aktivitet</h2></div>
              {loading ? <div className="space-y-3 p-4"><Skeleton className="h-12" /><Skeleton className="h-12" /></div> : failed ? <p className="p-4 text-sm text-muted-foreground">Aktiviteten kunde inte hämtas.</p> : activity.length === 0 ? <p className="p-5 text-sm leading-relaxed text-muted-foreground">Dagens starter och slutförda transporter visas här.</p> : <div className="divide-y">{activity.map(item => <Link key={item.key} to={demoOn ? todayHref : `/admin/assignments/${item.assignmentId}`} className="flex items-start gap-3 p-4 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"><span className={cn('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full', item.completed ? 'bg-success/10 text-success' : 'bg-primary/5 text-primary')}>{item.completed ? <CheckCheck className="h-3.5 w-3.5" /> : <Truck className="h-3.5 w-3.5" />}</span><div className="min-w-0 flex-1"><p className="text-xs"><span className="font-medium">{item.driver}</span> {item.completed ? 'slutförde' : 'startade'}</p><p className="mt-1 text-xs text-muted-foreground">{item.title}</p></div><time dateTime={item.timestamp} className="text-xs tabular-nums text-muted-foreground">{formatStockholmTime(item.timestamp)}</time></Link>)}</div>}
            </Card>
          </aside>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><p>{demoOn ? 'Du visar exempeldata i demoläge.' : assignmentQuery.dataUpdatedAt ? `Uppdrag hämtade ${formatStockholmTime(new Date(assignmentQuery.dataUpdatedAt))}` : 'Uppdrag hämtas från din verksamhet.'}</p><Button variant="ghost" size="sm" onClick={refresh} disabled={refreshing || demoOn}><RefreshCw className={cn('mr-2 h-3.5 w-3.5', refreshing && 'animate-spin')} />Uppdatera</Button></div>
      </div>
    </AdminLayout>
  );
}
