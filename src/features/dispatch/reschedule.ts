import { stockholmIso } from '@/lib/swedish-date';
import { formatStockholmTime, getStockholmDateKey, isAssignableAssignment, type DispatchAssignment } from './dispatch-utils';

export type PlannedJob = DispatchAssignment & { invoiced?: boolean; actual_stop?: string | null };
export type PlanChange = { scheduled_start: string; scheduled_end: string | null; assigned_driver_id?: string };

export function canReschedule(item: PlannedJob) {
  return isAssignableAssignment(item) && !item.actual_stop && !item.invoiced;
}

export function formatPlanTime(iso: string) {
  return `${getStockholmDateKey(iso)} ${formatStockholmTime(iso)}`;
}

export function formatPlan(plan: Pick<PlannedJob, 'scheduled_start' | 'scheduled_end'>) {
  return formatPlanTime(plan.scheduled_start) + (plan.scheduled_end ? ` – ${formatPlanTime(plan.scheduled_end)}` : '');
}

// Keep the original instant when editing only the other field or the driver,
// including the second occurrence of a repeated hour or sub-minute precision.
export function planInstant(date: string, time: string, original?: string | null) {
  if (original && formatPlanTime(original) === `${date} ${time}`) return original;
  return stockholmIso(date, time);
}

export function moveEnd(item: PlannedJob, start: string | null) {
  if (!start || !item.scheduled_end) return null;
  const duration = Date.parse(item.scheduled_end) - Date.parse(item.scheduled_start);
  if (!Number.isFinite(duration) || duration <= 0) return null;
  return new Date(Date.parse(start) + duration).toISOString();
}
