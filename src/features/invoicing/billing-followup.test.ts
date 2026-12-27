import { describe, expect, it } from 'vitest';
import { billingFollowUp, companyBillingJobs } from './billing-followup';

const now = Date.parse('2026-09-08T08:30:00Z');
const job = {
  status: 'completed', actual_stop: '2026-09-01T08:30:00Z', invoiced: false,
  company_id: 'our', id: 'one', ready: true, amount: 10.02,
};

describe('Seven-day billing follow-up', () => {
  it('excludes unknown billing state, duplicate IDs and other companies before summing', () => {
    const rows = [
      job, { ...job, company_id: 'other' }, { ...job, company_id: null },
      { ...job, id: 'repeat' }, { ...job, id: 'repeat', invoiced: true },
      { ...job, id: 'unknown', invoiced: undefined }, { ...job, id: 'cancelled', status: 'cancelled' },
    ];
    expect(companyBillingJobs(rows, 'our')).toEqual({ jobs: [job], skipped: 3 });
    expect(companyBillingJobs(rows, null).jobs).toEqual([]);
  });

  it('requires seven full days after a confirmed finish and a confirmed uninvoiced job', () => {
    const rows = [
      job, { ...job, actual_stop: null }, { ...job, actual_stop: 'invalid' },
      { ...job, actual_stop: '2026-09-01T08:30:00.001Z' }, { ...job, status: 'active' },
      { ...job, invoiced: true }, { ...job, invoiced: undefined },
    ];
    expect(billingFollowUp(rows, row => row, now).aged).toEqual([job]);
  });

  it('only adds ready amounts in öre and orders blocked jobs oldest first', () => {
    const blocked = { ...job, id: 'blocked', ready: false, amount: 1500 };
    const missing = { ...job, id: 'missing', amount: null, actual_stop: '2026-08-31T08:30:00Z' };
    const other = { ...job, id: 'other', amount: 0.01 };
    const result = billingFollowUp([job, blocked, other, missing], row => row, now);
    expect(result.ready).toEqual([job, other]);
    expect(result.review).toEqual([missing, blocked]);
    expect(result.amount).toBe(10.03);
    expect(result.missing).toBe(1);
  });

  it.each([NaN, Infinity, -10, 0])('never counts %s as a ready amount', amount => {
    const result = billingFollowUp([{ ...job, amount }], row => row, now);
    expect(result.amount).toBe(0);
    expect(result.review).toHaveLength(1);
  });
});
