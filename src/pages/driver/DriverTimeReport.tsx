import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useDriverAssignments } from '@/hooks/useData';
import { useAuth } from '@/hooks/useAuth';
import { useEffectiveDriverSettings } from '@/hooks/useDriverSettings';
import { calculateDecimalHours, formatSwedishDate } from '@/lib/format';
import { Skeleton } from '@/components/ui/skeleton';
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle2 } from 'lucide-react';

export default function DriverTimeReport() {
  const { user } = useAuth();
  const { data: assignments, isLoading, isError, refetch } = useDriverAssignments(user?.id);
  const { data: driverSettings } = useEffectiveDriverSettings(user?.id);
  const [period, setPeriod] = useState('week');

  const showTotalHours = driverSettings?.show_total_hours ?? true;

  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  const completed = (assignments ?? []).filter(a => a.status === 'completed' && a.actual_start && a.actual_stop);

  const filterByPeriod = (start: Date, end: Date) =>
    completed.filter(a => {
      const d = parseISO(a.actual_start!);
      return isWithinInterval(d, { start, end });
    });

  const weekAssignments = filterByPeriod(weekStart, weekEnd);
  const monthAssignments = filterByPeriod(monthStart, monthEnd);

  const totalHours = (items: typeof completed) =>
    items.reduce((sum, a) => sum + calculateDecimalHours(a.actual_start!, a.actual_stop!), 0);

  const weekHours = totalHours(weekAssignments);
  const monthHours = totalHours(monthAssignments);

  const currentItems = period === 'week' ? weekAssignments : monthAssignments;
  const currentHours = period === 'week' ? weekHours : monthHours;

  return (
      <div className="driver-page space-y-5">
        <header className="driver-page-heading"><h1>Tidrapport</h1><p>Dina slutförda uppdrag under veckan och månaden.</p></header>

        {isLoading ? (
          <div role="status"><span className="sr-only">Hämtar tidrapporten…</span><Skeleton className="h-48 w-full rounded-lg" /></div>
        ) : isError && !assignments ? (
          <div role="alert" className="driver-form-error"><p>Tidrapporten kunde inte hämtas.</p><Button variant="outline" className="mt-3" onClick={() => void refetch()}>Försök igen</Button></div>
        ) : (
          <>
            {showTotalHours && (
              <div className="driver-time-totals">
                <div><p>Denna vecka</p><strong>{weekHours.toFixed(1)} <span>timmar</span></strong></div>
                <div><p>Denna månad</p><strong>{monthHours.toFixed(1)} <span>timmar</span></strong></div>
              </div>
            )}

            <Tabs value={period} onValueChange={setPeriod}>
              <TabsList className="driver-period-tabs w-full" aria-label="Välj period för tidrapport">
                <TabsTrigger value="week" className="min-h-11 flex-1 text-sm">Vecka ({weekAssignments.length})</TabsTrigger>
                <TabsTrigger value="month" className="min-h-11 flex-1 text-sm">Månad ({monthAssignments.length})</TabsTrigger>
              </TabsList>
              <TabsContent value={period} className="mt-4 space-y-2">
                {currentItems.length === 0 && (
                  <div className="driver-empty"><p>Inga slutförda uppdrag under den här perioden.</p></div>
                )}
                {currentItems.map(a => {
                  const hours = calculateDecimalHours(a.actual_start!, a.actual_stop!);
                  return (
                    <Card key={a.id} className="hover:shadow-sm transition-shadow">
                      <CardContent className="py-3.5 px-4 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-foreground break-words">{a.customer?.name || a.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5 font-mono">{formatSwedishDate(a.actual_start!)}</p>
                        </div>
                        {showTotalHours && (
                          <div className="text-right shrink-0">
                            <p className="font-semibold text-sm text-foreground tabular-nums font-mono">{hours.toFixed(1)}h</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
                {currentItems.length > 0 && (
                  <div className="flex justify-between items-center pt-3 border-t text-sm font-medium px-1">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4 text-success" /> {currentItems.length} uppdrag
                    </span>
                    {showTotalHours && (
                      <span className="text-foreground font-semibold tabular-nums font-mono">{currentHours.toFixed(1)} timmar</span>
                    )}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
  );
}
