import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { SwedishDateInput } from '@/components/ui/swedish-date-input';
import { useAuth } from '@/hooks/useAuth';
import { useCreateAssignmentLog } from '@/hooks/useData';
import { formatPlanTime, planInstant } from '@/features/dispatch/reschedule';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { formatHours } from './report-period';

type Job = Pick<Tables<'assignments'>, 'id' | 'assigned_driver_id' | 'actual_start' | 'actual_stop' | 'company_id' | 'status' | 'invoiced'>;

/** Never turn a logged status change into hours without a dispatcher's review.
 * Only fill a missing stop. A concurrent driver update wins over this form. */
export function ConfirmMissingStop({ job, loggedAt }: { job: Job; loggedAt?: string }) {
  const { companyId, user, role } = useAuth();
  const client = useQueryClient();
  const log = useCreateAssignmentLog();
  const [draft, setDraft] = useState<string | null>(null);
  const started = Date.parse(job.actual_start ?? '');
  const suggested = loggedAt && Date.parse(loggedAt) > started && Date.parse(loggedAt) <= Date.now() ? loggedAt : null;
  const value = draft ?? (suggested ? formatPlanTime(suggested).replace(' ', 'T') : '');
  const [date, time] = value.split('T');
  const stop = value ? planInstant(date, time, draft === null ? suggested : null) : null;
  const end = Date.parse(stop ?? '');
  const valid = end > started && end <= Date.now();
  const save = useMutation({
    mutationFn: async () => {
      if (!valid || !stop || !user || !companyId || !job.actual_start || !job.assigned_driver_id) {
        throw new Error('Kontrollera föraren och stopptiden.');
      }
      const { error, data } = await supabase.from('assignments').update({ actual_stop: stop })
        .eq('company_id', companyId).eq('id', job.id).eq('status', 'completed').eq('invoiced', false)
        .eq('assigned_driver_id', job.assigned_driver_id).eq('actual_start', job.actual_start)
        .is('actual_stop', null).select('id').single();
      if (error || !data) throw new Error('Kunde inte spara stopptiden. Öppna uppdraget igen och kontrollera om tiden redan har ändrats.');
      return { userId: user.id, stop };
    },
    onSuccess: async ({ userId, stop }) => {
      toast.success('Stopptiden är sparad.');
      await log.mutateAsync({ assignment_id: job.id, user_id: userId, action: 'stop_confirmed', new_value: formatPlanTime(stop) })
        .catch(() => toast.warning('Stopptiden är sparad men historiken kunde inte uppdateras.'));
      await client.invalidateQueries({ queryKey: ['assignments'] });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  if (role !== 'admin' || job.company_id !== companyId || job.status !== 'completed' ||
      !job.actual_start || job.actual_stop || !job.assigned_driver_id || job.invoiced) return null;

  return (
    <section className="space-y-3 rounded-xl border border-warning/40 bg-warning/5 p-4 text-sm">
      <h3 className="font-semibold">Stopptid saknas</h3>
      <p>{suggested ? 'Förslaget är tiden då uppdraget markerades som klart. ' : ''}Stäm av med föraren innan du sparar. Tiden används i rapporter och kan påverka lön och fakturaunderlag.</p>
      <label className="block font-medium" htmlFor="verified-stop">Faktisk stopptid i Sverige</label>
      <SwedishDateInput id="verified-stop" type="datetime-local" value={value}
        disabled={save.isPending} onValueChange={setDraft} required />
      {value && <p role="status">{valid ? 'Tid från körstart ' + formatHours((end - started) / 3_600_000)
        : 'Stopptiden måste vara efter starten och får inte ligga i framtiden.'}</p>}
      <Button type="button" disabled={!valid || save.isPending || save.isSuccess} onClick={() => save.mutate()}>
        {save.isPending ? 'Sparar…' : 'Bekräfta och spara stopptid'}
      </Button>
    </section>
  );
}
