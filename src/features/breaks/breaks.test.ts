import { expect, it } from 'vitest';
import { breakMinutes, breaksByDay, stockholmMoment } from './breaks';

const rest = (id: string, from: string, to: string | null, driver = 'd1') => ({ id, driver_id: driver, started_at: from, ended_at: to });

it('reads clock times as Swedish time in winter and summer', () => {
  expect(stockholmMoment('2026-12-27', '09:45').toISOString()).toBe('2026-12-27T08:45:00.000Z');
  expect(stockholmMoment('2026-07-01', '00:10').toISOString()).toBe('2026-06-30T22:10:00.000Z');
});

it('gives a break after midnight to the night shift, once', () => {
  const days = new Map([
    ['mon', { driverId: 'd1', date: '2026-12-07', start: '2026-12-07T21:00:00Z', stop: '2026-12-08T05:00:00Z' }],
    ['tue', { driverId: 'd1', date: '2026-12-08', start: '2026-12-08T21:00:00Z', stop: '2026-12-09T05:00:00Z' }],
    ['other', { driverId: 'd2', date: '2026-12-07', start: '2026-12-07T21:00:00Z', stop: '2026-12-08T05:00:00Z' }],
  ]);
  const result = breaksByDay([
    rest('night', '2026-12-08T01:00:00Z', '2026-12-08T01:45:00Z'),
    rest('before', '2026-12-08T20:00:00Z', '2026-12-08T20:30:00Z'),
    rest('free day', '2026-12-10T10:00:00Z', '2026-12-10T10:30:00Z'),
  ], days);
  expect(result.get('mon')?.map(r => r.id)).toEqual(['night']);
  expect(result.get('tue')?.map(r => r.id)).toEqual(['before']);
  expect(result.has('other')).toBe(false);
});

it('counts minutes only for finished breaks', () => {
  expect(breakMinutes(rest('a', '2026-12-08T01:00:00Z', '2026-12-08T01:45:30Z'))).toBe(45);
  expect(breakMinutes(rest('a', '2026-12-08T01:00:00Z', null))).toBe(0);
});
