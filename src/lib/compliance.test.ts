import { describe, expect, it } from 'vitest';
import { daysUntil, expiryStatus, complianceSummary } from '@/lib/compliance';

function dateOffset(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

describe('expiryStatus', () => {
  it('returnerar none utan datum', () => {
    expect(expiryStatus(null)).toBe('none');
    expect(expiryStatus('202609-12-01')).toBe('none');
    expect(expiryStatus('2027-02-29')).toBe('none');
  });

  it('returnerar expired för passerade datum', () => {
    expect(expiryStatus(dateOffset(-1))).toBe('expired');
    expect(expiryStatus(dateOffset(-90))).toBe('expired');
  });

  it('returnerar warning inom 30 dagar', () => {
    expect(expiryStatus(dateOffset(0))).toBe('warning');
    expect(expiryStatus(dateOffset(15))).toBe('warning');
    expect(expiryStatus(dateOffset(30))).toBe('warning');
  });

  it('returnerar ok efter varningsfönstret', () => {
    expect(expiryStatus(dateOffset(31))).toBe('ok');
    expect(expiryStatus(dateOffset(365))).toBe('ok');
  });
});

describe('daysUntil', () => {
  it('räknar dagar korrekt', () => {
    expect(daysUntil(null)).toBeNull();
    expect(daysUntil(dateOffset(10))).toBe(10);
    expect(daysUntil(dateOffset(-5))).toBe(-5);
  });
});

describe('complianceSummary', () => {
  const license = { driver_id: 'a', doc_type: 'korkort', expires_at: dateOffset(60) };
  it('varnar för förare som bara har andra intyg', () => {
    const stats = complianceSummary([{ id: 'a' }, { id: 'b' }], [license, { ...license, driver_id: 'b', doc_type: 'adr' }], []);
    expect(stats.allClear).toBe(false);
    expect(stats.driversWithoutLicense).toEqual([{ id: 'b' }]);
  });
  it('visar inget klartecken utan underlag, vid saknade datum eller utgångna intyg', () => {
    expect(complianceSummary([], [], []).allClear).toBe(false);
    expect(complianceSummary([{ id: 'a' }], [{ ...license, expires_at: null }], [])).toMatchObject({ none: 1, allClear: false });
    expect(complianceSummary([{ id: 'a' }], [license], [{ due_date: null }]).allClear).toBe(false);
    expect(complianceSummary([{ id: 'a' }], [license], [{ due_date: dateOffset(-2) }]).allClear).toBe(false);
    expect(complianceSummary([{ id: 'a' }], [license], []).allClear).toBe(true);
  });
});
