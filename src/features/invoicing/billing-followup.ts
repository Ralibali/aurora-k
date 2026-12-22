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
