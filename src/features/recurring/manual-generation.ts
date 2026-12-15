import { getStockholmDateKey } from '@/features/dispatch/dispatch-utils';
import { supabase } from '@/integrations/supabase/client';
import type { Tables, TablesInsert } from '@/integrations/supabase/types';
import { stockholmIso } from '@/lib/swedish-date';

type Series = Tables<'recurring_assignment_series'>;
export type Selection = Pick<Series, 'id' | 'company_id' | 'updated_at'>;

export function legacyConflict(status: number, body: { error?: unknown; code?: unknown } | null) {
  return status === 500 && (body?.code === '42P10'
    || body?.error === 'there is no unique or exclusion constraint matching the ON CONFLICT specification');
}

export function occurrences(s: Series, now: Date): TablesInsert<'assignments'>[] {
  const jobs: TablesInsert<'assignments'>[] = [];
  const date = new Date(getStockholmDateKey(now) + 'T00:00:00Z');
  for (let i = 0; i < 14; i++, date.setUTCDate(date.getUTCDate() + 1)) {
    const day = date.toISOString().slice(0, 10);
    if (day < s.start_date || (s.end_date && day > s.end_date)) continue;
    const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    const matches = s.frequency === 'daily'
      || (s.frequency === 'weekly' && s.weekdays.includes(date.getUTCDay()))
      || (s.frequency === 'monthly' && s.day_of_month && date.getUTCDate() === Math.min(s.day_of_month, last));
    if (!matches) continue;
    const minute = stockholmIso(day, s.scheduled_time.slice(0, 5));
    // Never silently move a non-existent local time on the spring transition.
    if (!minute || !Number.isInteger(s.duration_minutes) || s.duration_minutes <= 0) throw new Error('Invalid schedule');
    const start = Date.parse(minute) + Number(s.scheduled_time.split(':')[2] ?? 0) * 1000;
    jobs.push({
      series_id: s.id, series_date: day, status: 'pending', company_id: s.company_id,
      customer_id: s.customer_id, assigned_driver_id: s.assigned_driver_id, vehicle_id: s.vehicle_id,
      title: s.title, address: s.address, instructions: s.instructions, priority: s.priority,
      scheduled_start: new Date(start).toISOString(),
      scheduled_end: new Date(start + s.duration_minutes * 60_000).toISOString(),
    });
  }
  return jobs;
}

// A separate admin action, one named series per click. All reads and the single
// atomic insert are made with the signed-in user's ordinary RLS permissions.
export async function createManually(selected: Selection, now = new Date()) {
  const { id, company_id: companyId, updated_at: version } = selected;
  const { data: s, error } = await supabase.from('recurring_assignment_series')
    .select('*, customer:customers(id,company_id), driver:profiles(id,company_id,role), vehicle:vehicles(id,company_id)')
    .eq('company_id', companyId).eq('id', id).eq('active', true).eq('updated_at', version).maybeSingle();
  if (error || !s || !s.active || s.id !== id || s.company_id !== companyId || s.updated_at !== version
    || s.customer?.company_id !== companyId || s.customer.id !== s.customer_id
    || s.driver?.company_id !== companyId || s.driver.id !== s.assigned_driver_id || s.driver.role !== 'driver'
    || (s.vehicle_id !== null && (s.vehicle?.company_id !== companyId || s.vehicle.id !== s.vehicle_id))) {
    return { error: 'Uppdatera sidan och kontrollera att serien är aktiv och att kund, förare och fordon är aktuella.' };
  }
  const jobs = occurrences(s, now);
  if (!jobs.length) return { message: 'Inga körningar planerade för serien de närmaste 14 dagarna.' };
  const existing = await supabase.from('assignments').select('series_date')
    .eq('company_id', companyId).eq('series_id', id).in('series_date', jobs.map(j => j.series_date!));
  if (existing.error || !existing.data) return { error: 'Befintliga uppdrag kunde inte kontrolleras. Inga uppdrag skickades.' };
  const dates = new Set(existing.data.map(row => row.series_date));
  const pending = jobs.filter(j => !dates.has(j.series_date));
  if (!pending.length) return { message: 'Alla uppdrag för serien finns redan.' };
  // The legacy partial unique index still enforces uniqueness at INSERT time.
  // Concurrent duplicates abort the entire batch. Never retry a write implicitly.
  const result = await supabase.from('assignments').insert(pending).select('id');
  if (result.error?.code === '23505') return { error: 'En annan körning hann före. Kontrollera planeringen och försök igen.' };
  if (result.error || result.data?.length !== pending.length) {
    return { error: 'Kunde inte bekräfta att uppdragen sparades. Kontrollera planeringen innan du försöker igen.' };
  }
  return { message: pending.length === 1 ? 'Ett uppdrag skapades manuellt.' : `${pending.length} uppdrag skapades manuellt.` };
}
