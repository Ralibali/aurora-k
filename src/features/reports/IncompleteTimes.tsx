import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import type { Tables } from '@/integrations/supabase/types';
import { supabase } from '@/integrations/supabase/client';
import { reviewTime } from './report-period';

type Job = Pick<Tables<'assignments'>, 'id' | 'title' | 'status' | 'scheduled_start' | 'actual_start' | 'actual_stop'> &
  { driver?: { full_name: string } | null };

export function IncompleteTimes({ jobs, driverView = false, showHours = true }: {
  jobs: Job[]; driverView?: boolean; showHours?: boolean;
}) {
  const { companyId, user } = useAuth();
  const ids = jobs.filter(job => job.actual_start && !job.actual_stop).map(job => job.id).sort();
  const enabled = showHours && !!companyId && !!user && ids.length > 0;
  const completion = useQuery({
    queryKey: ['assignment_logs', 'report-completions', companyId, user?.id, ids],
    enabled,
    queryFn: async () => {
      const byId = new Map<string, string>();
      for (let i = 0; i < ids.length; i += 50) {
        const { data, error } = await supabase.from('assignment_logs')
          .select('assignment_id, created_at')
          .eq('company_id', companyId!)
          .eq('action', 'status_changed')
          .eq('new_value', 'completed')
          .in('assignment_id', ids.slice(i, i + 50))
          .order('created_at', { ascending: false });
        if (error) throw error;
        for (const log of data) {
          if (!byId.has(log.assignment_id)) byId.set(log.assignment_id, log.created_at);
        }
      }
      return byId;
    },
  });
  if (!jobs.length) return null;
  return (
    <section className="space-y-2 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
      <h2 className="font-semibold">Tid att kontrollera · {jobs.length} uppdrag</h2>
      <p>Här saknas giltig start- eller stopptid. Dessa tider ingår inte i timsumman, löneberäkningen eller exporten.</p>
      {enabled && completion.isPending && <p role="status">Hämtar tid för statusändringen…</p>}
      {enabled && completion.isError && <p role="alert">Statusändringar kunde inte hämtas.
        <Button size="sm" variant="outline" className="ml-2" onClick={() => void completion.refetch()}>Försök igen</Button>
      </p>}
      <ul className="space-y-2">
        {jobs.map(job => (
          <li key={job.id} className="flex flex-wrap justify-between gap-x-3">
            <Link className="underline" to={`${driverView ? '/driver' : '/admin'}/assignments/${job.id}`}>
              {job.title}{!driverView && job.driver?.full_name && ` · ${job.driver.full_name}`}
            </Link>
            <span>{reviewTime(job, enabled && completion.isSuccess ? completion.data.get(job.id) : undefined)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
