import { describe, expect, it } from 'vitest';
import { getStockholmWeekKeys } from './dispatch-utils';

describe('Swedish calendar week boundaries', () => {
  it('keeps Sunday in the week that is ending', () => {
    expect(getStockholmWeekKeys('2026-12-06T12:00:00Z')).toEqual({ start: '2026-11-30', end: '2026-12-06' });
  });
  it('starts the next week at Swedish midnight rather than UTC midnight', () => {
    expect(getStockholmWeekKeys('2026-12-06T23:30:00Z')).toEqual({ start: '2026-12-07', end: '2026-12-13' });
  });
  it('handles the daylight-saving transition and a year-spanning week', () => {
    expect(getStockholmWeekKeys('2026-03-29T22:30:00Z')).toEqual({ start: '2026-03-30', end: '2026-04-05' });
    expect(getStockholmWeekKeys('2026-01-01T10:00:00Z')).toEqual({ start: '2025-12-29', end: '2026-01-04' });
  });
});
