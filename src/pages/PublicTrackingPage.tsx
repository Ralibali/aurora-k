import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, MapPin, Navigation, Phone, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useParams } from 'react-router-dom';
import { fetchSupabaseFunction } from '@/lib/supabase-url';
import { isValidMapCoordinate } from '@/lib/map-content';
import { AuroraBrand } from '@/components/AuroraBrand';
import '@/styles/public-workflows.css';

type TrackingData = {
  assignment: {
    title: string;
    status: string;
    scheduledStart: string;
    scheduledEnd: string | null;
    actualStart: string | null;
    actualStop: string | null;
    etaAt: string | null;
    arrivedAt: string | null;
    pickupAddress: string;
    deliveryAddress: string | null;
    customerName: string | null;
  };
  driver: { firstName: string; phone: string | null } | null;
  location: { latitude: number; longitude: number; heading: number | null; speed: number | null; updatedAt: string } | null;
};

const labels: Record<string, string> = {
  pending: 'Planerad',
  active: 'Pågående transport',
  completed: 'Levererad',
  delayed: 'Försenad',
  cancelled: 'Avbruten',
};

function formatDate(value?: string | null) {
  if (!value) return '—';
  return new Date(value).toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

const brand = <header className="workflow-tracking-header"><div><AuroraBrand /></div></header>;

function Step({ title, done, active, time }: { title: string; done: boolean; active?: boolean; time?: string | null }) {
  return (
    <div className="group flex gap-3">
      <div className="flex flex-col items-center"><div className={`flex h-7 w-7 items-center justify-center rounded-full border-2 ${done ? 'border-success bg-success text-success-foreground' : active ? 'border-success bg-success/15 text-success' : 'border-border bg-card text-muted-foreground'}`}>{done ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-3.5 w-3.5" />}</div><div className={`min-h-8 w-0.5 flex-1 group-last:hidden ${done ? 'bg-success' : 'bg-border'}`} /></div>
      <div className="pb-5 group-last:pb-0"><p className={`font-semibold ${done || active ? 'text-foreground' : 'text-muted-foreground'}`}>{title}</p>{time && <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(time)}</p>}</div>
    </div>
  );
}

export default function PublicTrackingPage() {
  const { token = '' } = useParams();
  const controllerRef = useRef<AbortController | null>(null);
  const tokenRef = useRef(token);
  tokenRef.current = token;
  const [loadedToken, setLoadedToken] = useState<string | null>(null);
  const [data, setData] = useState<TrackingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (manual = false) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    if (manual) setRefreshing(true);
    try {
      if (!token) throw new Error('Spårningslänken saknas.');
      const payload = await fetchSupabaseFunction<TrackingData>('track-assignment', { token }, { signal: controller.signal });
      if (!payload.assignment?.status) throw new Error('Spårningen gav ett ogiltigt svar.');
      if (!controller.signal.aborted && tokenRef.current === token) { setData(payload); setError(''); }
    } catch (loadError) {
      if (!controller.signal.aborted && tokenRef.current === token) {
        // A temporary outage may keep the last status visible; a revoked or expired
        // link must immediately hide the transport, location and driver details.
        if (loadError instanceof Error && 'status' in loadError && [400, 401, 403, 404, 410].includes(Number(loadError.status))) setData(null);
        setError(loadError instanceof Error ? loadError.message : 'Spårningen kunde inte laddas');
      }
    } finally {
      if (!controller.signal.aborted && tokenRef.current === token) { setLoading(false); setRefreshing(false); }
      if (controllerRef.current === controller) controllerRef.current = null;
    }
  }, [token]);

  useEffect(() => {
    setData(null); setError(''); setLoading(true); setLoadedToken(token);
    void load();
    const interval = window.setInterval(() => { if (!document.hidden && !controllerRef.current) void load(); }, 20_000);
    return () => { window.clearInterval(interval); controllerRef.current?.abort(); };
  }, [load, token]);

  if (loading || loadedToken !== token) return <div className="aurora-public-workflow workflow-tracking-page">{brand}<div className="workflow-tracking-content" role="status" aria-label="Laddar transport"><Skeleton className="h-16 w-full" /><Skeleton className="h-72 w-full" /></div></div>;
  if (!data) return <div className="aurora-public-workflow workflow-tracking-page">{brand}<main className="workflow-tracking-content" id="main-content"><Card><CardContent className="p-8 text-center"><MapPin className="mx-auto mb-3 h-10 w-10 text-muted-foreground" /><h1 className="text-xl font-bold">Spårningen är inte tillgänglig</h1><p className="mt-2 text-sm text-muted-foreground">{error}</p><Button className="mt-4" variant="outline" disabled={refreshing} onClick={() => void load(true)}>{refreshing ? 'Laddar…' : 'Försök igen'}</Button></CardContent></Card></main></div>;

  const { assignment, driver, location } = data;
  const active = assignment.status === 'active' || assignment.status === 'delayed';
  const completed = assignment.status === 'completed';
  const cancelled = assignment.status === 'cancelled';
  const hasPosition = location && isValidMapCoordinate(location.latitude, location.longitude);
  const mapsUrl = hasPosition ? `https://www.google.com/maps?q=${location.latitude},${location.longitude}` : '';

  return (
    <div className="aurora-public-workflow workflow-tracking-page">
      <header className="workflow-tracking-header"><div><AuroraBrand /><div><p className="workflow-eyebrow">Din leverans</p><h1>Följ din transport.</h1></div></div></header>
      <main className="workflow-tracking-content" id="main-content">
        {error && <p role="alert" className="rounded-[24px] border border-warning/30 bg-warning/10 p-4 text-sm text-warning">Status kunde inte uppdateras. Senast hämtade uppgifter visas. Använd Uppdatera status för att försöka igen.</p>}
        {cancelled && <p role="status" className="rounded-[24px] border border-border bg-card p-4 text-sm">Transporten är avbruten. Kontakta transportören om du har frågor.</p>}
        <Card><CardContent className="space-y-5 p-5">
          <div className="tracking-job-heading flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm font-medium text-muted-foreground">{assignment.customerName || 'Transportuppdrag'}</p><h2 className="mt-1 text-xl font-bold">{assignment.title}</h2></div><Badge className="tracking-status" data-status={assignment.status}>{labels[assignment.status] || assignment.status}</Badge></div>
          <div className="rounded-xl bg-muted p-4 text-sm"><p className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-info" /><span><strong>Från:</strong> {assignment.pickupAddress}</span></p>{assignment.deliveryAddress && <p className="mt-2 flex gap-2"><Navigation className="mt-0.5 h-4 w-4 shrink-0 text-success" /><span><strong>Till:</strong> {assignment.deliveryAddress}</span></p>}</div>
          {!cancelled && <div><Step title="Transport planerad" done={active || completed} active={!active && !completed && !cancelled} time={assignment.scheduledStart} /><Step title="Chauffören är på väg" done={completed} active={active} time={assignment.actualStart} /><Step title={assignment.arrivedAt || completed ? "Ankomst registrerad" : "Ankomst"} done={Boolean(assignment.arrivedAt) || completed} active={active && !assignment.arrivedAt} time={assignment.arrivedAt} /><Step title="Levererad" done={completed} active={false} time={assignment.actualStop} /></div>}
        </CardContent></Card>

        {active && <Card className="border-success/30 bg-success/10"><CardContent className="space-y-3 p-5"><div className="flex items-center justify-between"><div><p className="text-lg font-semibold text-success">{driver?.firstName || 'Chauffören'} är på väg</p>{assignment.etaAt && <p className="mt-1 font-semibold">Beräknad ankomst {formatDate(assignment.etaAt)}</p>}<p className="mt-0.5 text-sm text-muted-foreground">Senast uppdaterad {location ? new Date(location.updatedAt).toLocaleTimeString('sv-SE', { timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit' }) : 'position saknas'}</p></div><RefreshCw className={`h-5 w-5 text-muted-foreground ${refreshing ? 'animate-spin' : ''}`} /></div>{hasPosition && <Button asChild className="w-full"><a href={mapsUrl} target="_blank" rel="noreferrer"><MapPin className="mr-2 h-4 w-4" />Visa senaste position</a></Button>}{driver?.phone && <Button asChild variant="outline" className="w-full bg-card"><a href={`tel:${driver.phone}`}><Phone className="mr-2 h-4 w-4" />Ring {driver.firstName}</a></Button>}</CardContent></Card>}
        <Button variant="ghost" className="w-full" disabled={refreshing} onClick={() => void load(true)}><RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />Uppdatera status</Button>
        <p className="pb-6 text-center text-xs text-muted-foreground">Position visas endast under ett aktivt uppdrag och uppdateras automatiskt.</p>
      </main>
    </div>
  );
}
