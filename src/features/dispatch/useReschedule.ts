import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { deliverAssignmentNotifications, useCreateAssignmentLog } from '@/hooks/useData';
import { supabase } from '@/integrations/supabase/client';
import { sendDriverAssignmentPush } from '@/lib/driver-notifications';
import { canReschedule, formatPlan, type PlanChange, type PlannedJob } from './reschedule';

export function useReschedule() {
  const { companyId, user } = useAuth();
  const client = useQueryClient();
  const log = useCreateAssignmentLog();

  return useMutation({
    mutationFn: async ({ job, change }: { job: PlannedJob; change: PlanChange; driverName?: string }) => {
      if (!companyId || !user || !canReschedule(job) || job.id.startsWith('demo-')) {
        throw new Error('Uppdraget kan inte planeras om.');
      }

      // Compare against the schedule the dispatcher actually saw when opening
      // the dialog. A driver may have started, or a colleague moved the job.
      const update = supabase.from('assignments').update(change)
        .eq('company_id', companyId).eq('id', job.id).eq('status', job.status)
        .is('actual_start', null).is('actual_stop', null).eq('invoiced', false)
        .eq('scheduled_start', job.scheduled_start);
      if (job.scheduled_end) update.eq('scheduled_end', job.scheduled_end);
      else update.is('scheduled_end', null);
      if (job.assigned_driver_id) update.eq('assigned_driver_id', job.assigned_driver_id);
      else update.is('assigned_driver_id', null);

      const { data, error } = await update.select('id, scheduled_start, scheduled_end, assigned_driver_id').single();
      if (error || !data) {
        throw new Error(error?.code === 'PGRST116'
          ? 'Uppdraget har ändrats eller är inte längre tillgängligt. Stäng och öppna det igen för att se den aktuella planeringen.'
          : 'Det gick inte att spara planeringen. Kontrollera anslutningen och försök igen.');
      }
      return { data, userId: user.id };
    },
    onSuccess: ({ data, userId }, { job, driverName }) => {
      const newDriver = data.assigned_driver_id !== job.assigned_driver_id;
      toast.success('Planeringen sparad', { description: formatPlan(data) });
      void log.mutateAsync({
        assignment_id: job.id, user_id: userId, action: 'schedule_changed',
        old_value: formatPlan(job) + (newDriver ? ` · ${job.driver?.full_name || 'Ej tilldelad'}` : ''),
        new_value: formatPlan(data) + (newDriver ? ` · ${driverName}` : ''),
      }).catch(() => toast.warning('Planeringen är sparad men ändringshistoriken kunde inte uppdateras.'));
      // Only a new driver queues a confirmation email in the database.
      if (newDriver) deliverAssignmentNotifications();
      if (data.assigned_driver_id) {
        void sendDriverAssignmentPush(data.assigned_driver_id, newDriver ? 'Nytt uppdrag' : 'Ändrad tid för uppdrag',
          `${job.title} · ${formatPlan(data)}`, job.id).then(sent => {
          if (!sent) toast.warning('Planeringen är sparad. Avisera föraren själv eftersom pushnotisen inte kunde skickas.');
        });
      }
    },
    onSettled: async () => { await client.invalidateQueries({ queryKey: ['assignments'] }); },
  });
}
