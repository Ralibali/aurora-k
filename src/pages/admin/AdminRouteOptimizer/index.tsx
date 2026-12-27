import { SwedishDateInput } from '@/components/ui/swedish-date-input';
import { computeDrivingRoute, drivingAddresses, googleDirectionsUrl } from '@/features/routes/google-route';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { formatStockholmTime, getStockholmDateKey, isOpenAssignment } from '@/features/dispatch/dispatch-utils';
import { ArrowDown, ArrowUp, CalendarDays, MapPin, Route, Save, Sparkles, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useGoogleMapsAvailable } from '@/lib/google-maps';
import { AdminLayout } from '@/components/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useAssignments, useDrivers } from '@/hooks/useData';
import { useDemoMode } from '@/hooks/useDemoMode';
import { demoDrivers, demoRouteStops } from '@/lib/demo-data';
import { moveStop, optimizeRoute } from '@/features/routes/route-order';
import { supabase } from '@/integrations/supabase/client';
import { DayOptimizerPanel } from '@/features/routes/DayOptimizerPanel';

const RouteMapLeaflet = lazy(() => import('../AdminRouteMapLeaflet'));
const RouteMapGoogle = lazy(() => import('../AdminRouteMapGoogle'));

type RouteAssignment = {
  id: string;
  title: string;
  address: string;
  pickup_address?: string | null;
  delivery_address?: string | null;
  status: string;
  scheduled_start: string;
  scheduled_end?: string | null;
  assigned_driver_id?: string | null;
  route_sequence?: number | null;
  geofence_lat?: number | null;
  geofence_lng?: number | null;
};

export default function AdminRouteOptimizerPage() {
  const mapsAvailable = useGoogleMapsAvailable();
  const [googleRequested, setGoogleRequested] = useState(false);
  const showGoogle = googleRequested && mapsAvailable;
  const { data: assignments } = useAssignments();
  const { data: drivers } = useDrivers();
  const { enabled: demoEnabled } = useDemoMode();
  const [selectedDriver, setSelectedDriver] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => getStockholmDateKey());
  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [road, setRoad] = useState<{ key: string; result: Awaited<ReturnType<typeof computeDrivingRoute>> } | null>(null);
  const [routing, setRouting] = useState(false);
  const [saving, setSaving] = useState(false);

  const effectiveDrivers = demoEnabled && (!drivers || drivers.length === 0) ? demoDrivers : (drivers ?? []);

  const availableAssignments = useMemo(() => {
    if (!selectedDriver) return [];
    return (assignments ?? [])
      .filter(item => item.assigned_driver_id === selectedDriver && getStockholmDateKey(item.scheduled_start) === selectedDate && isOpenAssignment(item))
      .map(item => item as RouteAssignment)
      .sort((a, b) => (a.route_sequence ?? 9999) - (b.route_sequence ?? 9999) || a.scheduled_start.localeCompare(b.scheduled_start));
  }, [assignments, selectedDate, selectedDriver]);

  useEffect(() => {
    setOrderedIds(availableAssignments.map(item => item.id));
  }, [availableAssignments]);

  const orderedAssignments = orderedIds
    .map(id => availableAssignments.find(item => item.id === id))
    .filter((item): item is RouteAssignment => Boolean(item));
  const roadKey = JSON.stringify(orderedAssignments.map(a => [a.id, a.address, a.pickup_address, a.delivery_address]));
  const currentRoadKey = useRef(roadKey);
  useEffect(() => { currentRoadKey.current = roadKey; }, [roadKey]);
  const activeRoad = showGoogle && road?.key === roadKey ? road.result : null;
  const calculateRoad = async () => {
    setRouting(true);
    setRoad(null);
    try {
      const result = await computeDrivingRoute(orderedAssignments);
      if (currentRoadKey.current !== roadKey) return;
      setRoad({ key: roadKey, result });
      setGoogleRequested(true);
    } catch (error) {
      if (currentRoadKey.current !== roadKey) return;
      // The service validates address counts locally, before contacting Google.
      const count = drivingAddresses(orderedAssignments).length;
      if ((count < 2 || count > 27) && error instanceof Error) {
        toast.error(error.message);
      } else {
        setGoogleRequested(false);
        toast.error('Körvägen kunde inte beräknas. Grundkartan visar fortfarande stoppens ordning.');
      }
    } finally { setRouting(false); }
  };
  const showDemoExample = demoEnabled && orderedAssignments.length === 0;

  const optimize = () => {
    const next = optimizeRoute(orderedAssignments);
    setOrderedIds(next.map(item => item.id));
    const withCoordinates = orderedAssignments.filter(item => item.geofence_lat != null && item.geofence_lng != null).length;
    toast.success(withCoordinates >= 2 ? 'Körordningen optimerades efter närmaste stopp.' : 'Stopp utan koordinater sorterades efter planerad tid.');
  };

  const save = async () => {
    if (!orderedAssignments.length) return;
    setSaving(true);
    try {
      const results = await Promise.all(orderedAssignments.map((item, index) =>
        supabase.from('assignments').update({ route_sequence: index + 1 } as never).eq('id', item.id),
      ));
      const failure = results.find(result => result.error);
      if (failure?.error) throw failure.error;
      toast.success('Körordningen sparades och visas för föraren.');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Kunde inte spara körordningen');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Slingor och ruttplanering" description="Ordna och spara dagens stopp till föraren">
      <div className="space-y-5">
        <DayOptimizerPanel />
        <Card className="border-primary/10 bg-gradient-to-br from-primary/5 via-card to-card"><CardContent className="p-6"><div className="flex gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10"><Route className="h-5 w-5 text-primary" /></div><div><h2 className="font-bold">Verklig körordning</h2><p className="mt-1 text-sm text-muted-foreground">Optimera efter koordinater, flytta stopp manuellt och spara ordningen. Stopp utan koordinater sorteras efter planerad tid.</p></div></div></CardContent></Card>

        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1"><label htmlFor="route-driver" className="text-sm font-medium">Förare</label><Select value={selectedDriver} onValueChange={setSelectedDriver}><SelectTrigger id="route-driver" className="w-[220px]"><SelectValue placeholder="Välj förare" /></SelectTrigger><SelectContent>{effectiveDrivers.map(driver => <SelectItem key={driver.id} value={driver.id}>{driver.full_name}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1"><label htmlFor="route-date" className="text-sm font-medium">Datum</label><SwedishDateInput id="route-date" type="date" value={selectedDate} onValueChange={setSelectedDate} className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm" /></div>
          <Button variant="outline" onClick={optimize} disabled={orderedAssignments.length < 2}><Sparkles className="mr-1 h-4 w-4" /> Optimera</Button>
          {mapsAvailable && (
            <Button variant="outline" onClick={calculateRoad} disabled={routing || !orderedAssignments.length}>
              {routing ? 'Beräknar…' : 'Beräkna körväg i Google Maps'}
            </Button>
          )}
          <Button onClick={save} disabled={!orderedAssignments.length || saving || showDemoExample}><Save className="mr-1 h-4 w-4" /> {saving ? 'Sparar…' : 'Spara körordning'}</Button>
        </div>

        {!selectedDriver && !showDemoExample && <Card><CardContent className="py-12 text-center text-muted-foreground"><Users className="mx-auto mb-3 h-10 w-10 opacity-30" /><p>Välj förare och datum.</p></CardContent></Card>}
        {selectedDriver && orderedAssignments.length === 0 && !showDemoExample && <Card><CardContent className="py-12 text-center text-muted-foreground"><CalendarDays className="mx-auto mb-3 h-10 w-10 opacity-30" /><p>Inga aktiva uppdrag för vald dag.</p></CardContent></Card>}

        {showDemoExample && <Card><CardHeader><CardTitle className="flex items-center gap-2 text-sm">Exempelrutt <Badge variant="secondary">Demo</Badge></CardTitle></CardHeader><CardContent className="space-y-2">{demoRouteStops.map((item, index) => <div key={item.id} className="flex gap-3 rounded-lg border p-3"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">{index + 1}</div><div><p className="font-medium">{item.title}</p><p className="text-xs text-muted-foreground">{item.address}</p></div></div>)}</CardContent></Card>}

        {orderedAssignments.length > 0 && <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card className="min-w-0 overflow-hidden">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-sm">Ruttkarta</CardTitle>
                {mapsAvailable && (
                  <Button size="sm" variant="outline" disabled={routing} onClick={() => setGoogleRequested(value => !value)}>
                    {showGoogle ? 'Visa grundkarta' : 'Visa Google Maps'}
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {activeRoad
                  ? `${activeRoad.distanceKm.toLocaleString('sv-SE', { maximumFractionDigits: 1 })} km · cirka ${activeRoad.minutes} min körning enligt Google Maps. Stopptid och trafik tillkommer. Kontrollera fordonets höjd- och viktbegränsningar.`
                  : showGoogle
                    ? 'Streckade linjer visar stoppens ordning. Beräkna körväg för vägavstånd och uppskattad körtid.'
                    : <>
                        {googleRequested && 'Google Maps kunde inte laddas. '}
                        Grundkartan visar stoppens ordning. Öppna en adress i Google Maps för vägbeskrivning.
                      </>}
              </p>
            </CardHeader>
            <CardContent className="p-0">
              <div className="h-[420px]">
                <Suspense fallback={<div role="status" className="flex h-full items-center justify-center">Laddar karta…</div>}>
                  {showGoogle
                    ? <RouteMapGoogle assignments={orderedAssignments} roadPath={activeRoad?.path} />
                    : <RouteMapLeaflet assignments={orderedAssignments} />}
                </Suspense>
              </div>
            </CardContent>
          </Card>
          <Card><CardHeader><CardTitle className="text-sm">Körordning ({orderedAssignments.length} stopp)</CardTitle></CardHeader><CardContent className="space-y-2">{orderedAssignments.map((item, index) => <div key={item.id} className="flex items-center gap-3 rounded-lg border p-3"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">{index + 1}</div><div className="min-w-0 flex-1"><p className="truncate font-medium">{item.title}</p><p className="flex items-center gap-1 truncate text-xs text-muted-foreground"><MapPin className="h-3 w-3" /> {item.address}</p><a href={googleDirectionsUrl(item)} target="_blank" rel="noopener noreferrer" className="text-xs text-primary underline">Öppna körväg i Google Maps</a><p className="text-xs text-muted-foreground">{formatStockholmTime(item.scheduled_start)}{item.geofence_lat == null && <Badge variant="outline" className="ml-2 text-[10px]">saknar koordinat</Badge>}</p></div><div className="flex gap-1"><Button variant="ghost" size="icon" aria-label={`Flytta upp ${item.title}`} onClick={() => setOrderedIds(moveStop(orderedIds, index, -1))} disabled={index === 0}><ArrowUp className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label={`Flytta ned ${item.title}`} onClick={() => setOrderedIds(moveStop(orderedIds, index, 1))} disabled={index === orderedAssignments.length - 1}><ArrowDown className="h-4 w-4" /></Button></div></div>)}</CardContent></Card>
        </div>}
      </div>
    </AdminLayout>
  );
}
