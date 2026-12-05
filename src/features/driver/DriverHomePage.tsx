import { useEffect, useMemo, useState } from 'react';
import { Clock, Inbox, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/hooks/useAuth';
import { useDriverAssignments, useProfile, useSettings } from '@/hooks/useData';
import { useEffectiveDriverSettings } from '@/hooks/useDriverSettings';
import { DriverHomeAssignmentCard } from '@/features/driver/DriverHomeAssignmentCard';
import { driverAssignmentGroups } from './assignment-flow';
import { formatStockholmTime } from '@/features/dispatch/dispatch-utils';

const filters = [
  { key: 'current', label: 'Idag & tidigare' },
  { key: 'upcoming', label: 'Kommande' },
  { key: 'open', label: 'Alla öppna' },
  { key: 'completed', label: 'Slutförda' },
  { key: 'cancelled', label: 'Avbokade' },
] as const;
type Filter = typeof filters[number]['key'];
const emptyMessages: Record<Filter, string> = {
  current: 'Inga fler körningar att ta hand om i dag.',
  upcoming: 'Du har inga kommande uppdrag ännu.',
  open: 'Alla dina uppdrag är omhändertagna.',
  completed: 'Dina slutförda uppdrag kommer att visas här.',
  cancelled: 'Du har inga avbokade uppdrag.',
};

export default function DriverHomePage() {
  const { user } = useAuth();
  const { data: profile } = useProfile(user?.id);
  const { data: assignments, isLoading, isError, refetch } = useDriverAssignments(user?.id);
  const { data: settings } = useSettings();
  const { data: driverSettings } = useEffectiveDriverSettings(user?.id);
  const [now, setNow] = useState(() => new Date());
  const [filter, setFilter] = useState<Filter>('current');
  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(interval);
  }, []);
  const groups = useMemo(() => driverAssignmentGroups(assignments ?? [], now), [assignments, now]);
  const matchingRows = filter === 'open' ? [...groups.current, ...groups.upcoming] : groups[filter];
  const nextAssignment = groups.current[0] ?? groups.upcoming[0];
  const showNext = Boolean(nextAssignment) && (filter === 'current' || filter === 'open');
  const rows = showNext ? matchingRows.filter(assignment => assignment.id !== nextAssignment.id) : matchingRows;
  const greeting = profile?.full_name ? `Hej, ${String(profile.full_name).split(' ')[0]}` : 'Din arbetsdag';
  const officePhone = settings?.phone?.trim();

  return (
    <div className="driver-home">
      <div className="driver-greeting"><div><h1>{greeting}</h1><p>{now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm', weekday: 'long', day: 'numeric', month: 'long' })}</p></div><time dateTime={now.toISOString()} className="driver-clock">{formatStockholmTime(now)}</time></div>
      {isError && <Alert variant="destructive"><AlertDescription>{assignments?.length ? 'Kunde inte uppdatera dina uppdrag. Senast hämtade uppgifter visas.' : 'Kunde inte hämta dina uppdrag.'} <Button variant="outline" size="sm" onClick={() => void refetch()}>Försök igen</Button></AlertDescription></Alert>}
      {isLoading ? <div role="status"><span className="sr-only">Hämtar dina uppdrag…</span><Skeleton className="h-[320px] w-full rounded-lg" /></div> : showNext && <section aria-labelledby="driver-next-heading"><h2 id="driver-next-heading" className="driver-section-heading">{nextAssignment.actual_start ? 'Pågående körning' : groups.current.length ? 'Nästa körning' : 'Nästa planerade körning'}</h2><DriverHomeAssignmentCard assignment={nextAssignment} primary /></section>}
      {((driverSettings?.show_time_report ?? true) || officePhone) && <div className="driver-quick-links">
        {(driverSettings?.show_time_report ?? true) && <Link to="/driver/time-report"><Clock aria-hidden="true" />Tidrapport</Link>}
        {officePhone && <a href={`tel:${officePhone.replace(/\s/g, '')}`}><Phone aria-hidden="true" />Kontakta kontoret</a>}
      </div>}
      <section aria-labelledby="driver-assignment-heading">
        <h2 id="driver-assignment-heading" className="driver-list-heading">Mina uppdrag</h2>
        <div className="driver-filters" role="group" aria-label="Filtrera mina uppdrag">{filters.map(item => <button key={item.key} type="button" className="driver-filter" aria-pressed={filter === item.key} onClick={() => setFilter(item.key)}>{item.label}<span>{item.key === 'open' ? groups.current.length + groups.upcoming.length : groups[item.key].length}</span></button>)}</div>
        {!isLoading && !isError && rows.length === 0 && <div className="driver-empty"><Inbox aria-hidden="true" /><p>{showNext && matchingRows.length > 0 ? 'Inga fler uppdrag i det här urvalet.' : emptyMessages[filter]}</p>{filter === 'current' && groups.upcoming.length > 0 && <Button variant="link" className="mt-2" onClick={() => setFilter('upcoming')}>Visa kommande uppdrag</Button>}</div>}
        <div className="driver-assignment-list">{rows.map(assignment => <DriverHomeAssignmentCard key={assignment.id} assignment={assignment} />)}</div>
      </section>
    </div>
  );
}
