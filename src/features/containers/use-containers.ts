import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import type { Container, ContainerMovement, MovementForm, ReportAction } from './container';

type Result<T> = Promise<{ data: T | null; error: { message: string; code?: string } | null }>;
type Query<T> = Result<T[]> & {
  eq(column: string, value: string): Query<T>;
  is(column: string, value: null): Query<T>;
  order(column: string, options: { ascending: boolean }): Query<T>;
  limit(count: number): Query<T>;
};
// Lovable generates the shared types after the migration. Keep the new tables local until then.
const client = supabase as unknown as {
  from(name: 'containers'): { select(columns: string): Query<Container> };
  from(name: 'container_movements'): { select(columns: string): Query<ContainerMovement> };
  rpc(name: 'register_containers', args: Record<string, unknown>): Result<number>;
  rpc(name: 'edit_container' | 'report_container_movement', args: Record<string, unknown>): Result<Container>;
};

function required<T>({ data, error }: { data: T | null; error: { message: string; code?: string } | null }): T {
  if (error) {
    // A failed fetch has no database code. Say what to do instead of "Failed to fetch".
    throw new Error(error.code ? error.message : 'Ingen kontakt med servern. Det du skrivit finns kvar. Försök igen när du har täckning.');
  }
  if (data === null) throw new Error('Servern bekräftade inte ändringen. Försök igen.');
  return data;
}

export function useContainers() {
  const { companyId } = useAuth();
  return useQuery({
    queryKey: ['containers', companyId], enabled: !!companyId, refetchInterval: 60_000, refetchOnWindowFocus: true,
    queryFn: async () => required(await client.from('containers').select('*').eq('company_id', companyId!).is('archived_at', null)),
  });
}

/** One container, also when it has been removed from the register: an old label must still give an answer. */
export function useContainer(id: string | undefined) {
  const { companyId } = useAuth();
  return useQuery({
    queryKey: ['containers', companyId, id], enabled: !!companyId && !!id, refetchOnWindowFocus: true,
    queryFn: async () => required(await client.from('containers').select('*').eq('company_id', companyId!).eq('id', id!))[0] ?? null,
  });
}

export const HISTORY_LIMIT = 200;
export function useContainerHistory(id: string | undefined) {
  const { companyId } = useAuth();
  return useQuery({
    queryKey: ['containers', companyId, id, 'history'], enabled: !!companyId && !!id,
    queryFn: async () => required(await client.from('container_movements').select('*').eq('container_id', id!).order('created_at', { ascending: false }).limit(HISTORY_LIMIT)),
  });
}

function useContainerMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>, message: (output: Output) => string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: output => {
      void qc.invalidateQueries({ queryKey: ['containers'] });
      toast.success(message(output));
    },
  });
}

export const useRegisterContainers = () => useContainerMutation(
  async (input: { numbers: string[]; kind: string; volume: number | null; address: string }) => required(await client.rpc('register_containers', {
    p_numbers: input.numbers, p_kind: input.kind, p_volume_m3: input.volume, p_address: input.address,
  })), count => count === 1 ? '1 container är tillagd.' : `${count} containrar är tillagda.`);

export const useEditContainer = () => useContainerMutation(
  async (input: { id: string; number: string; kind: string; volume: number | null; archived: boolean }) => required(await client.rpc('edit_container', {
    p_container_id: input.id, p_number: input.number, p_kind: input.kind, p_volume_m3: input.volume, p_archived: input.archived,
  })), row => row.archived_at ? `${row.number} är borttagen ur registret.` : `${row.number} är sparad.`);

export const useReportMovement = () => useContainerMutation(
  async (input: { operationId: string; containerId: string; action: ReportAction; form: MovementForm }) => required(await client.rpc('report_container_movement', {
    p_operation_id: input.operationId, p_container_id: input.containerId, p_action: input.action,
    p_customer_name: input.form.customer, p_project_number: input.form.project, p_address: input.form.address, p_note: input.form.note,
    p_lat: input.form.lat, p_lng: input.form.lng,
  })), row => `${row.number} är uppdaterad.`);
