import { useState, useMemo, Fragment, useRef, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/AdminLayout';
import { useAssignments, useDrivers } from '@/hooks/useData';
import { toast } from 'sonner';
import { RescheduleDialog } from '@/features/dispatch/RescheduleDialog';
import { canReschedule, type PlannedJob, type PlanChange } from '@/features/dispatch/reschedule';
import type { DispatchDriver } from '@/features/dispatch/AssignDriverDialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatStockholmTime, getStockholmDateKey, sentenceCaseDateLabel } from '@/features/dispatch/dispatch-utils';
import { AlertTriangle, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  format,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  addWeeks,
  subWeeks,
  addMonths,
  subMonths,
} from 'date-fns';
import { sv } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { useDemoMode } from '@/hooks/useDemoMode';
import { demoCalendarAssignments, demoDrivers } from '@/lib/demo-data';
import { CalendarDays } from 'lucide-react';

type ViewMode = 'week' | 'month';
type Move = { job: PlannedJob; date: string; driver?: DispatchDriver };
const unassigned = { id: 'unassigned', full_name: 'Ej tilldelade' };

const statusLabels: Record<string, string> = { pending: 'Planerad', active: 'Pågående', delayed: 'Försenad', completed: 'Slutförd', cancelled: 'Avbokad', unassigned: 'Ej tilldelad' };

export default function AdminCalendar() {
  const navigate = useNavigate();
  const { data: assignments, isLoading, isError, isFetching, refetch } = useAssignments();
  const { data: drivers } = useDrivers();
  const { enabled: demoEnabled } = useDemoMode();
  const [currentDate, setCurrentDate] = useState(() => new Date(`${getStockholmDateKey()}T12:00:00`));
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [driverFilter, setDriverFilter] = useState<string>('all');

  const [demoChanges, setDemoChanges] = useState<Record<string, PlanChange>>({});
  const [move, setMove] = useState<Move | null>(null);
  const dragged = useRef<PlannedJob | null>(null);
  const [dropTarget, setDropTarget] = useState('');
  const effectiveAssignments = useMemo<PlannedJob[]>(() => demoEnabled
    ? demoCalendarAssignments.map(item => {
      const updated = { ...item, ...demoChanges[item.id] };
      return { ...updated, driver: demoDrivers.find(driver => driver.id === updated.assigned_driver_id) };
    }) : assignments ?? [], [assignments, demoEnabled, demoChanges]);
  const effectiveDrivers = demoEnabled ? demoDrivers : drivers ?? [];
  const visibleDrivers = [unassigned, ...effectiveDrivers].filter(driver => driverFilter === 'all' || driver.id === driverFilter);

  function openJob(job: PlannedJob) {
    const date = getStockholmDateKey(job.scheduled_start);
    if (!demoEnabled) navigate(`/admin/assignments/${job.id}`);
    else if (canReschedule(job)) setMove({ job, date, driver: effectiveDrivers.find(driver => driver.id === job.assigned_driver_id) });
    else toast.info('Bara planerade exempeluppdrag kan flyttas.');
  }

  function dragSource(job: PlannedJob) {
    const draggable = canReschedule(job);
    return {
      draggable,
      onClick: () => openJob(job),
      onDragStart: (event: DragEvent) => {
        if (!draggable) return event.preventDefault();
        dragged.current = job;
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('application/x-aurora-assignment', job.id);
      },
      onDragEnd: () => { dragged.current = null; setDropTarget(''); },
    };
  }

  function dropZone(date: string, row?: DispatchDriver) {
    const key = date + (row?.id ?? '');
    return {
      'data-date': date,
      'data-driver': row?.id,
      'data-over': dropTarget === key,
      onDragOver: (event: DragEvent) => {
        if (!dragged.current) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setDropTarget(key);
      },
      onDragLeave: (event: DragEvent) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropTarget('');
      },
      onDrop: (event: DragEvent) => {
        const job = dragged.current;
        if (!job) return;
        event.preventDefault();
        dragged.current = null;
        setDropTarget('');
        if (row === unassigned && job.assigned_driver_id) {
          toast.info('Välj en förare eller släpp på förarens nuvarande rad för att bara ändra datum.');
          return;
        }
        const driver = row ?? effectiveDrivers.find(driver => driver.id === job.assigned_driver_id);
        setMove({ job, date, driver: driver === unassigned ? undefined : driver });
      },
    };
  }

  const filteredAssignments = useMemo(() => {
    if (!effectiveAssignments.length) return [];
    if (driverFilter === 'all') return effectiveAssignments;
    return effectiveAssignments.filter((a) => driverFilter === 'unassigned' ? !a.assigned_driver_id : a.assigned_driver_id === driverFilter);
  }, [effectiveAssignments, driverFilter]);

  const days = useMemo(() => {
    if (viewMode === 'week') {
      const start = startOfWeek(currentDate, { locale: sv });
      const end = endOfWeek(currentDate, { locale: sv });
      return eachDayOfInterval({ start, end });
    }
    const start = startOfMonth(currentDate);
    const end = endOfMonth(currentDate);
    // Pad start to Monday
    const firstDay = startOfWeek(start, { locale: sv });
    const lastDay = endOfWeek(end, { locale: sv });
    return eachDayOfInterval({ start: firstDay, end: lastDay });
  }, [currentDate, viewMode]);

  const assignmentsByDay = useMemo(() => {
    const map = new Map<string, typeof filteredAssignments>();
    for (const a of filteredAssignments) {
      const key = getStockholmDateKey(a.scheduled_start);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(a);
    }
    // Sort each day by time
    for (const [, list] of map) {
      list.sort((a, b) => new Date(a.scheduled_start).getTime() - new Date(b.scheduled_start).getTime());
    }
    return map;
  }, [filteredAssignments]);

  const navigate_period = (dir: 1 | -1) => {
    if (viewMode === 'week') {
      setCurrentDate(prev => dir === 1 ? addWeeks(prev, 1) : subWeeks(prev, 1));
    } else {
      setCurrentDate(prev => dir === 1 ? addMonths(prev, 1) : subMonths(prev, 1));
    }
  };

  const headerLabel = viewMode === 'week'
    ? `${format(days[0], 'd MMM', { locale: sv })} – ${format(days[days.length - 1], 'd MMM yyyy', { locale: sv })}`
    : format(currentDate, 'MMMM yyyy', { locale: sv });

  const today = getStockholmDateKey();

  const statusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500/15 border-green-500/30 text-green-700 dark:text-green-400';
      case 'active': return 'bg-blue-500/15 border-blue-500/30 text-blue-700 dark:text-blue-400';
      case 'delayed': return 'bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-400';
      case 'cancelled': return 'bg-destructive/15 border-destructive/30 text-destructive';
      default: return 'bg-orange-500/15 border-orange-500/30 text-orange-700 dark:text-orange-400';
    }
  };

  return (
    <AdminLayout title="Kalender">
      <div className="min-w-0 space-y-4">
        {!demoEnabled && isError && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg border border-destructive/30 bg-card p-4">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            <p className="flex-1 text-sm">Kalenderns uppdrag kunde inte hämtas.</p>
            <Button variant="outline" size="sm" disabled={isFetching} onClick={() => void refetch()}>Försök igen</Button>
          </div>
        )}

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="icon" aria-label="Föregående period" onClick={() => navigate_period(-1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date(`${getStockholmDateKey()}T12:00:00`))}>
              Idag
            </Button>
            <Button variant="outline" size="icon" aria-label="Nästa period" onClick={() => navigate_period(1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <h2 className="text-lg font-semibold ml-2">{sentenceCaseDateLabel(headerLabel)}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={driverFilter} onValueChange={setDriverFilter}>
              <SelectTrigger className="w-[180px] h-9" aria-label="Filtrera på förare">
                <SelectValue placeholder="Alla förare" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alla förare</SelectItem>
                <SelectItem value="unassigned">Saknar förare</SelectItem>
                {effectiveDrivers.map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={viewMode} onValueChange={(v) => setViewMode(v as ViewMode)}>
              <SelectTrigger className="w-[120px] h-9" aria-label="Kalendervy">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">Vecka</SelectItem>
                <SelectItem value="month">Månad</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" onClick={() => navigate('/admin/assignments/new')}>
              <Plus className="h-4 w-4 mr-1" /> Skapa uppdrag
            </Button>
          </div>
        </div>

        {/* Skeleton during load */}
        {!demoEnabled && isLoading && effectiveAssignments.length === 0 && (
          <div className="grid grid-cols-7 gap-2">
            {[...Array(7)].map((_, i) => <Skeleton key={i} className="h-[180px] w-full rounded-lg" />)}
          </div>
        )}

        {/* CTA overlay when no assignments at all */}
        {!isLoading && !isError && effectiveAssignments.length === 0 && (
          <div className="rounded-lg border border-dashed border-border bg-card/50 p-8 text-center">
            <div className="inline-flex items-center justify-center h-12 w-12 rounded-2xl bg-primary/5 border border-primary/10 mb-3">
              <CalendarDays className="h-6 w-6 text-primary/70" />
            </div>
            <h3 className="text-base font-semibold text-foreground mb-1">Skapa veckans första uppdrag</h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto mb-4">
              När du planerar uppdrag visas de här som färgade block per dag och förare — så hela teamet ser veckan i taget.
            </p>
            <Button size="sm" onClick={() => navigate('/admin/assignments/new')}>
              <Plus className="h-4 w-4 mr-1" /> Skapa uppdrag
            </Button>
          </div>
        )}

        {effectiveAssignments.some(canReschedule) && <p className="text-sm text-muted-foreground">
          <span className="hidden md:inline">Dra ett planerat uppdrag till en dag{viewMode === 'week' && ' eller förare'} och bekräfta flytten. </span>
          {demoEnabled ? 'Öppna ett exempeluppdrag för att prova en tidsändring.' : 'Öppna ett planerat uppdrag och välj Ändra tid för att justera klockslaget.'}
        </p>}
        {move && <RescheduleDialog job={move.job} targetDate={move.date} driver={move.driver}
          onClose={() => setMove(null)}
          demo={demoEnabled ? {
            jobs: effectiveAssignments,
            save: change => setDemoChanges(previous => ({ ...previous, [move.job.id]: { ...previous[move.job.id], ...change } })),
          } : undefined}
        />}
        {viewMode === 'week' && <>
         <div className="hidden md:block overflow-x-auto rounded-2xl border" role="region" aria-label="Veckoplanering per förare" tabIndex={0}>
          <div className="admin-calendar-grid"><div className="bg-muted/30 text-sm font-medium">Förare</div>{days.map(day => <div key={day.toISOString()} className={cn('text-sm', format(day,'yyyy-MM-dd') === today && 'bg-muted/60')}><p className="text-xs text-muted-foreground">{sentenceCaseDateLabel(format(day,'EEE',{locale:sv}))}</p><p className="mt-1 font-semibold">{format(day,'d MMM',{locale:sv})}</p></div>)}
           {visibleDrivers.map(driver => <Fragment key={driver.id}>
             <div className="text-sm font-medium">{driver.full_name}</div>
             {days.map(day => {
               const key = format(day, 'yyyy-MM-dd');
               const jobs = (assignmentsByDay.get(key) ?? []).filter(a => driver === unassigned ? !a.assigned_driver_id : a.assigned_driver_id === driver.id);
               return <div key={key} {...dropZone(key, driver)} className="min-h-28 data-[over=true]:bg-primary/10 data-[over=true]:ring-2 data-[over=true]:ring-inset data-[over=true]:ring-primary">
                 {jobs.map(a => <button key={a.id} {...dragSource(a)}
                   className="admin-calendar-job break-words [&[draggable=true]]:cursor-grab"
                   aria-label={`${key} ${formatStockholmTime(a.scheduled_start)} ${a.title}, ${statusLabels[a.status] ?? a.status}, ${driver.full_name}`}
                   data-status={a.status} data-unassigned={!a.assigned_driver_id}>
                   <span className="block font-medium tabular-nums">{formatStockholmTime(a.scheduled_start)}</span>
                   <span className="mt-1 block">{a.title}</span>
                 </button>)}
               </div>;
             })}
           </Fragment>)}
          </div>
         </div>
         <div className="space-y-4 md:hidden">{visibleDrivers.map(driver => {
          const jobs=days.flatMap(day=>(assignmentsByDay.get(format(day,'yyyy-MM-dd'))||[])).filter(a=>driver.id==='unassigned' ? !a.assigned_driver_id : a.assigned_driver_id===driver.id);
          return <section key={driver.id} className="rounded-2xl border p-4"><h2 className="mb-3 text-sm font-semibold">{driver.full_name}</h2>{jobs.length ? jobs.map(a=><button key={a.id} className="admin-calendar-job" data-status={a.status} data-unassigned={!a.assigned_driver_id} onClick={() => openJob(a)}><span className="block text-xs text-muted-foreground">{sentenceCaseDateLabel(format(new Date(getStockholmDateKey(a.scheduled_start) + 'T12:00:00'),'EEE d MMM',{locale:sv}))} · {formatStockholmTime(a.scheduled_start)}</span><span className="mt-1 block font-medium">{a.title}</span></button>) : <p className="text-sm text-muted-foreground">Inga uppdrag den här veckan.</p>}</section>;
         })}</div>
        </>}
        {viewMode === 'month' && <>
        {/* Calendar Grid */}
        <div className="overflow-x-auto rounded-lg border bg-card" role="region" aria-label="Transportkalender, rulla i sidled på små skärmar" tabIndex={0}>
          <div className="min-w-[760px]">
          {/* Day headers */}
          <div className="grid grid-cols-7 border-b">
            {['Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör', 'Sön'].map(d => (
              <div key={d} className="text-center text-xs font-medium text-muted-foreground py-2 border-r last:border-r-0">
                {d}
              </div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7">
            {days.map((day, i) => {
              const key = format(day, 'yyyy-MM-dd');
              const dayAssignments = assignmentsByDay.get(key) || [];
              const isToday = key === today;
              const isCurrentMonth = isSameMonth(day, currentDate);
              const maxShow = 4;
              const overflow = dayAssignments.length - maxShow;

              return (
                <div
                  key={key}
                  {...dropZone(key)}
                  className={cn(
                    'data-[over=true]:bg-primary/10 data-[over=true]:ring-2 data-[over=true]:ring-inset data-[over=true]:ring-primary',
                    'border-r border-b last:border-r-0 p-1.5',
                    'min-h-[100px]',
                    !isCurrentMonth && viewMode === 'month' && 'bg-muted/30',
                  )}
                >
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate(`/admin/assignments?date=${key}${driverFilter === 'unassigned' ? '&filter=unassigned' : ''}`)}
                    aria-label={`Visa transporter ${format(day, 'd MMMM yyyy', { locale: sv })}`}
                    className={cn(
                      'mb-1 h-7 w-7 rounded-full p-0 text-xs',
                      isToday && 'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground',
                      !isToday && !isCurrentMonth && 'text-muted-foreground/50',
                    )}
                  >
                    {format(day, 'd')}
                  </Button>
                  <div className="space-y-0.5">
                    {dayAssignments.slice(0, maxShow).map(a => (
                      <button
                        key={a.id}
                        {...dragSource(a)}
                        className={cn(
                          '[&[draggable=true]]:cursor-grab w-full text-left text-[11px] leading-tight px-1.5 py-1.5 rounded border truncate block hover:opacity-80 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          statusColor(a.status),
                        )}
                        title={`${formatStockholmTime(a.scheduled_start)} ${a.title} — ${statusLabels[a.status] ?? a.status} — ${a.driver?.full_name || 'Ej tilldelad'}`}
                        aria-label={`${formatStockholmTime(a.scheduled_start)} ${a.title}, ${statusLabels[a.status] ?? a.status}, ${a.driver?.full_name || 'Ej tilldelad'}`}
                      >
                        <span className="font-medium">{formatStockholmTime(a.scheduled_start)}</span>{' '}
                        {a.title}
                      </button>
                    ))}
                    {overflow > 0 && (
                      <Button variant="ghost" size="sm" className="h-6 px-1 text-[10px] text-muted-foreground" onClick={() => navigate(`/admin/assignments?date=${key}`)}>Visa {overflow} till</Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          </div>
        </div>
        </>}
      </div>
    </AdminLayout>
  );
}
