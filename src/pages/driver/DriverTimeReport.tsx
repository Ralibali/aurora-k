import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useDriverAssignments } from '@/hooks/useData';
import { useAuth } from '@/hooks/useAuth';
import { useEffectiveDriverSettings } from '@/hooks/useDriverSettings';
import { workedHours } from '@/lib/salary-calculation';
import { formatHours, reportDate, reportJobs, reportPeriod } from '@/features/reports/report-period';
import { IncompleteTimes } from '@/features/reports/IncompleteTimes';
import { DriverBreaks } from '@/features/breaks/DriverBreaks';
import { Skeleton } from '@/components/ui/skeleton';
import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle2 } from 'lucide-react';

export default function DriverTimeReport() {
  const { user } = useAuth();
  const { data: assignments, isLoading, isError, refetch } = useDriverAssignments(user?.id);
  const { data: driverSettings } = useEffectiveDriverSettings(user?.id);
  const [period, setPeriod] = useState('week');

  const showTotalHours = driverSettings?.show_total_hours ?? true;

  const week = reportJobs(assignments ?? [], reportPeriod('week'));
  const month = reportJobs(assignments ?? [], reportPeriod('month'));
  const weekHours = workedHours(week.timed);
  const monthHours = workedHours(month.timed);
  const { timed: currentItems, incomplete } = period === 'week' ? week : month;
  const currentHours = period === 'week' ? weekHours : monthHours;

  return (
      <div className="driver-page space-y-5">
        <header className="driver-page-heading"><h1>Tidrapport</h1><p>Dina slutförda uppdrag under veckan och månaden.</p></header>
        {user && <DriverBreaks driverId={user.id} />}

        {isLoading ? (
          <div role="status"><span className="sr-only">Hämtar tidrapporten…</span><Skeleton className="h-48 w-full rounded-lg" /></div>
        ) : isError && !assignments ? (
          <div role="alert" className="driver-form-error"><p>Tidrapporten kunde inte hämtas.</p><Button variant="outline" className="mt-3" onClick={() => void refetch()}>Försök igen</Button></div>
        ) : (
          <>
            {showTotalHours && (
              <div className="driver-time-totals">
                <div><p>Denna vecka</p><strong>{formatHours(weekHours)}</strong></div>
                <div><p>Denna månad</p><strong>{formatHours(monthHours)}</strong></div>
              </div>
            )}

            <Tabs value={period} onValueChange={setPeriod}>
              <TabsList className="driver-period-tabs w-full" aria-label="Välj period för tidrapport">
                <TabsTrigger value="week" className="min-h-11 flex-1 text-sm">Vecka ({week.timed.length + week.incomplete.length})</TabsTrigger>
                <TabsTrigger value="month" className="min-h-11 flex-1 text-sm">Månad ({month.timed.length + month.incomplete.length})</TabsTrigger>
              </TabsList>
              <TabsContent value={period} className="mt-4 space-y-2">
                {incomplete.length > 0 && <IncompleteTimes jobs={incomplete} driverView showHours={showTotalHours} />}
                {currentItems.length === 0 && !incomplete.length && (
                  <div className="driver-empty"><p>Inga slutförda uppdrag under den här perioden.</p></div>
                )}
                {currentItems.map(a => {
                  const hours = workedHours([a]);
                  return (
                    <Card key={a.id} className="hover:shadow-sm transition-shadow">
                      <CardContent className="py-3.5 px-4 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-foreground break-words">{a.customer?.name || a.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5 font-mono">{reportDate(a.actual_start!)}</p>
                        </div>
                        {showTotalHours && (
                          <div className="text-right shrink-0">
                            <p className="font-semibold text-sm text-foreground tabular-nums font-mono">{formatHours(hours)}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
                {currentItems.length > 0 && (
                  <div className="flex justify-between items-center pt-3 border-t text-sm font-medium px-1">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4 text-success" /> {currentItems.length} uppdrag med registrerad tid
                    </span>
                    {showTotalHours && (
                      <span className="text-foreground font-semibold tabular-nums font-mono">{formatHours(currentHours)}</span>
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
