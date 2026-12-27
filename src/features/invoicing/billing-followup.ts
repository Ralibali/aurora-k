type Job = { status: string; invoiced: boolean; actual_stop: string | null };

/** Time since the confirmed finish, not a due date or a claim that money is owed. */
export function needsBillingReview(job: Job, now: number) {
  return (
    job.status === 'completed' &&
    job.invoiced === false &&
    !!job.actual_stop &&
    now - Date.parse(job.actual_stop) >= 7 * 86_400_000
  );
}

/** A duplicate can contradict the first row's invoice state. Omit both until reconciled. */
export function companyBillingJobs<T extends Job & { id: string; company_id: string | null }>(
  rows: readonly T[], companyId: string | null,
) {
  const own = rows.filter(row => companyId && row.company_id === companyId);
  const counts = new Map<string, number>();
  for (const row of own) counts.set(row.id, (counts.get(row.id) ?? 0) + 1);
  const completed = own.filter(row => row.status === 'completed');
  const jobs = completed.filter(row => row.id && counts.get(row.id) === 1 && typeof row.invoiced === 'boolean');
  return { jobs, skipped: completed.length - jobs.length };
}

export function billingFollowUp<T extends Job>(
  jobs: readonly T[],
  readiness: (job: T) => { ready: boolean; amount: number | null },
  now: number,
) {
  const aged = jobs.filter(job => needsBillingReview(job, now))
    .sort((a, b) => Date.parse(a.actual_stop!) - Date.parse(b.actual_stop!));
  const ready: T[] = [];
  const review: T[] = [];
  let ore = 0;
  let missing = 0;
  for (const job of aged) {
    const state = readiness(job);
    const value = state.amount === null ? NaN : Math.round(state.amount * 100);
    if (state.ready && Number.isSafeInteger(value) && value > 0) {
      ready.push(job);
      ore += value;
    } else {
      review.push(job);
      if (!Number.isSafeInteger(value) || value < 0) missing++;
    }
  }
  return { aged, ready, review, amount: ore / 100, missing };
}
