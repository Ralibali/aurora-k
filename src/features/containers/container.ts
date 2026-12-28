export type ContainerStatus = 'depot' | 'on_site' | 'on_truck' | 'out_of_service';
export type MovementAction = 'registered' | 'delivered' | 'picked_up' | 'returned' | 'out_of_service' | 'updated';
export type ReportAction = Exclude<MovementAction, 'registered'>;

type Place = { customer_name: string; project_number: string; address: string; note: string; lat: number | null; lng: number | null };

export type Container = Place & {
  id: string; company_id: string; number: string; kind: string; volume_m3: number | null; status: ContainerStatus;
  status_since: string; updated_at: string; updated_by_name: string; archived_at: string | null;
};
export type ContainerMovement = Place & {
  id: string; container_id: string; action: MovementAction; status: ContainerStatus; reporter_name: string; created_at: string;
};

/** Same colours as the steps of a job, see docs/design-norrsken.md. */
export const statusInfo: Record<ContainerStatus, { label: string; badge: 'success' | 'info' | 'warning' | 'outline' }> = {
  on_site: { label: 'Ute hos kund', badge: 'info' },
  on_truck: { label: 'På bilen', badge: 'success' },
  depot: { label: 'På gården', badge: 'outline' },
  out_of_service: { label: 'Ur drift', badge: 'warning' },
};
export const statusOrder: ContainerStatus[] = ['on_site', 'on_truck', 'depot', 'out_of_service'];

export const movementLabel: Record<MovementAction, string> = {
  registered: 'Lades till', delivered: 'Lämnad hos kund', picked_up: 'Hämtad', returned: 'Ställd på gården',
  out_of_service: 'Tagen ur drift', updated: 'Uppgifter ändrade',
};

/** What can happen next. The first one is the usual step. */
export function nextActions(status: ContainerStatus): ReportAction[] {
  if (status === 'on_site') return ['picked_up', 'returned', 'delivered', 'updated', 'out_of_service'];
  if (status === 'on_truck') return ['delivered', 'returned', 'updated', 'out_of_service'];
  if (status === 'depot') return ['delivered', 'picked_up', 'updated', 'out_of_service'];
  return ['returned', 'delivered', 'updated'];
}

export function actionLabel(action: ReportAction, status: ContainerStatus): string {
  if (action === 'delivered') return status === 'on_site' ? 'Flytta till ny plats' : 'Lämna hos kund';
  if (action === 'picked_up') return 'Hämta';
  if (action === 'returned') return 'Ställ på gården';
  if (action === 'out_of_service') return 'Ta ur drift';
  return 'Ändra uppgifter';
}

export type MovementForm = { customer: string; project: string; address: string; note: string; lat: number | null; lng: number | null };
export const emptyMovementForm: MovementForm = { customer: '', project: '', address: '', note: '', lat: null, lng: null };

export const currentForm = (c: Container): MovementForm => ({
  customer: c.customer_name, project: c.project_number, address: c.address, note: c.note, lat: c.lat, lng: c.lng,
});

/** The database checks the same rules. */
export function movementError(action: ReportAction, status: ContainerStatus, form: MovementForm): string | null {
  const needsPlace = action === 'delivered' || (action === 'updated' && status === 'on_site');
  if (needsPlace && !form.address.trim() && form.lat === null) return 'Ange adress eller använd din position.';
  if (action === 'out_of_service' && !form.note.trim()) return 'Skriv varför containern tas ur drift.';
  return null;
}

export function daysSince(iso: string, now = new Date()): number {
  const day = (date: Date) => Date.parse(date.toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' }));
  return Math.max(0, Math.round((day(now) - day(new Date(iso))) / 86_400_000));
}
export function daysLabel(iso: string, now = new Date()): string {
  const days = daysSince(iso, now);
  return days === 0 ? 'sedan i dag' : days === 1 ? '1 dag' : `${days} dagar`;
}

export function placeLabel(c: Pick<Container, 'status' | 'address' | 'lat'>): string {
  const place = c.address || (c.lat !== null ? 'Position på kartan' : '');
  if (c.status === 'on_truck') return place ? `Hämtad från ${place}` : 'På väg';
  return place || (c.status === 'depot' ? 'Gården' : 'Plats inte angiven');
}

/** The saved position is exact, so it goes before the address. A container on a truck has no fixed place. */
export function mapUrl(place: { status: ContainerStatus; address: string; lat: number | null; lng: number | null }): string | null {
  if (place.status === 'on_truck') return null;
  const query = place.lat !== null && place.lng !== null ? `${place.lat},${place.lng}` : place.address.trim();
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : null;
}

export function filterContainers(items: Container[], search: string, status: ContainerStatus | 'all'): Container[] {
  const words = search.trim().toLocaleLowerCase('sv').split(/\s+/).filter(Boolean);
  return items
    .filter(c => status === 'all' || c.status === status)
    .filter(c => {
      const text = [c.number, c.kind, c.customer_name, c.project_number, c.address, c.note].join(' ').toLocaleLowerCase('sv');
      return words.every(word => text.includes(word));
    })
    .sort((a, b) => a.number.localeCompare(b.number, 'sv', { numeric: true }));
}

export const containerSize = (c: Pick<Container, 'kind' | 'volume_m3'>) =>
  [c.kind, c.volume_m3 !== null ? `${String(c.volume_m3).replace('.', ',')} m³` : ''].filter(Boolean).join(' · ');

export function parseVolume(text: string): number | null | undefined {
  if (!text.trim()) return null;
  const value = Number(text.trim().replace(',', '.'));
  return Number.isFinite(value) && value > 0 && value < 100_000 ? value : undefined;
}

/** "C-001" and 3 give C-001, C-002 and C-003. */
export function numberSeries(first: string, count: number): string[] {
  const match = first.trim().match(/^(.*?)(\d+)$/);
  if (!match || !Number.isInteger(count) || count < 1 || count > 500) return [];
  const [, prefix, digits] = match;
  return Array.from({ length: count }, (_, i) => `${prefix}${String(Number(digits) + i).padStart(digits.length, '0')}`);
}
export const parseNumbers = (text: string): string[] => text.split(/[\n,;]+/).map(n => n.trim()).filter(Boolean);

/** The job form writes the container numbers in the instructions, see buildServiceInstructions. */
export function jobContainers(service: string | null | undefined, instructions: string | null | undefined): { number: string; action: 'delivered' | 'picked_up' }[] {
  if (!service?.startsWith('Container') || !instructions) return [];
  const read = (label: string) => instructions.match(new RegExp(`^${label}: (.+)$`, 'm'))?.[1].trim();
  const jobs: { number: string | undefined; action: 'delivered' | 'picked_up' }[] = [
    { number: read('Container-ID'), action: service.endsWith('hämtning') ? 'picked_up' : 'delivered' },
    { number: read('Container ut'), action: 'delivered' },
    { number: read('Container in'), action: 'picked_up' },
  ];
  return jobs.filter((job): job is { number: string; action: 'delivered' | 'picked_up' } => !!job.number);
}

export const containerPath = (role: 'admin' | 'driver', id: string) => `/${role}/containers/${id}`;
/** The address in the QR code. It opens the right view for whoever is logged in. */
export const containerLink = (origin: string, id: string) => `${origin}/c/${id}`;
