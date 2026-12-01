import { describe, expect, it } from 'vitest';
import { buildAttentionItems } from './attention-items';
import type { DispatchAssignment } from '@/features/dispatch/dispatch-utils';

const now = new Date('2026-09-08T08:00:00Z');
const assignment = (values: Partial<DispatchAssignment> = {}): DispatchAssignment => ({
  id: 'job', status: 'pending', scheduled_start: '2026-09-08T07:30:00Z', assigned_driver_id: 'driver-1', ...values,
});

describe('dashboard attention routing', () => {
  it('opens the matching dispatch filter across dates for each transport issue', () => {
    const items = buildAttentionItems([
      assignment({ id: 'late' }),
      assignment({ id: 'unassigned', scheduled_start: '2026-09-12T10:00:00Z', assigned_driver_id: null }),
      assignment({ id: 'delayed', status: 'delayed', actual_start: '2026-09-08T07:30:00Z' }),
      assignment({ id: 'proof', status: 'completed', require_signature: true }),
    ], [], now);
    expect(items.map(({ id, count, href }) => ({ id, count, href }))).toEqual([
      { id: 'late', count: 1, href: '/admin/assignments?filter=overdue&date=all' },
      { id: 'delayed', count: 1, href: '/admin/assignments?filter=delayed&date=all' },
      { id: 'unassigned', count: 1, href: '/admin/assignments?filter=unassigned&date=all' },
      { id: 'proof', count: 1, href: '/admin/assignments?filter=proof&date=all' },
      { id: 'invoice-review', count: 1, href: '/admin/invoice-basis' },
    ]);
  });

  it('does not flag cancelled jobs or a job whose recorded start already exists', () => {
    const items = buildAttentionItems([
      assignment({ status: 'cancelled', assigned_driver_id: null }),
      assignment({ actual_start: '2026-09-08T07:32:00Z' }),
    ], [], now);
    expect(items).toEqual([]);
  });

  it('marks yesterday’s invoice overdue after midnight in Stockholm, before UTC midnight', () => {
    const items = buildAttentionItems([], [
      { status: 'sent', due_date: '2026-09-08' },
      { status: 'sent', due_date: '2026-09-09' },
      { status: 'paid', due_date: '2026-09-01' },
    ], new Date('2026-09-08T22:30:00Z'));
    expect(items).toEqual([expect.objectContaining({ id: 'overdue', count: 1 })]);
  });

  it('keeps missing delivery proof out of invoice-ready work', () => {
    const items = buildAttentionItems([
      assignment({ id: 'photo', status: 'completed', require_photo: true }),
      { ...assignment({ id: 'ready', status: 'completed', require_signature: true, signature_url: 'signature.png' }), customer: { pricing_type: 'per_delivery', price_per_delivery: 500 } },
    ], [], now, { deviationsAvailable: true });
    expect(items.map(({ id, count }) => ({ id, count }))).toEqual([
      { id: 'proof', count: 1 },
      { id: 'invoice-review', count: 1 },
      { id: 'invoice-ready', count: 1 },
    ]);
  });
  it('does not label missing prices, unresolved deviations or unavailable checks invoice-ready', () => {
    const ready = { ...assignment({ id: 'job', status: 'completed' }), customer: { pricing_type: 'per_delivery', price_per_delivery: 500 } };
    expect(buildAttentionItems([ready], [], now).some(item => item.id === 'invoice-ready')).toBe(false);
    expect(buildAttentionItems([ready], [], now, { deviationsAvailable: true, openDeviations: [{ assignment_id: 'job' }] }).some(item => item.id === 'invoice-ready')).toBe(false);
    expect(buildAttentionItems([{ ...ready, customer: { pricing_type: 'per_hour', price_per_hour: 700 } }], [], now, { deviationsAvailable: true }).some(item => item.id === 'invoice-ready')).toBe(false);
    expect(buildAttentionItems([ready], [], now, { deviationsAvailable: true })).toContainEqual(expect.objectContaining({ id: 'invoice-ready', href: '/admin/invoice-basis' }));
  });


  it('shows drivers waiting at a stop, linking a single wait straight to its assignment', () => {
    const active = assignment({ id: 'active-job', status: 'active', actual_start: '2026-09-08T07:30:00Z' });
    const single = buildAttentionItems([active], [], now, { runningWaits: [{ assignment_id: 'active-job', started_at: '2026-09-08T07:35:00Z' }, { assignment_id: 'other-company', started_at: '2026-09-08T07:00:00Z' }] });
    expect(single).toEqual([expect.objectContaining({ id: 'waiting', tone: 'amber', count: 1, href: '/admin/assignments/active-job', description: expect.stringContaining('längst 25 min') })]);
    const several = buildAttentionItems([active, { ...active, id: 'second' }], [], now, { runningWaits: [{ assignment_id: 'active-job', started_at: '2026-09-08T07:50:00Z' }, { assignment_id: 'second', started_at: '2026-09-08T07:40:00Z' }] });
    expect(several[0]).toMatchObject({ id: 'waiting', count: 2, href: '/admin/assignments?filter=active&date=all', description: expect.stringContaining('längst 20 min') });
  });
});
