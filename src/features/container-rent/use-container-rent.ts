import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import type { Rate, Rental } from './rent';

type Result<T> = Promise<{ data: T | null; error: { message: string; code?: string } | null }>;
type Rows<T> = Result<T[]> & { eq(column: string, value: string | number): Rows<T>; order(column: string): Rows<T>; range(from: number, to: number): Result<T[]> };
// Lovable generates the shared types after the migration. Keep the new tables local until then.
const client = supabase as unknown as {
  from(name: 'container_rentals'): { select(columns: string): Rows<Rental> };
  from(name: 'container_rates'): { select(columns: string): Rows<Rate>; upsert(row: Rate & { company_id: string }): Result<null>; delete(): Rows<null> };
  rpc(name: 'adjust_container_rental', args: Record<string, unknown>): Result<Rental>;
};
function check(error: { message: string; code?: string } | null) {
  if (error) throw new Error(error.code ? error.message : 'Ingen kontakt med servern. Försök igen.');
}

export function useContainerRent(enabled = true) {
  const { companyId } = useAuth();
  return useQuery({
    // The first word is shared with the register: a moved container refreshes the rent too.
    queryKey: ['containers', 'rent', companyId], enabled: enabled && !!companyId, refetchOnWindowFocus: true,
    queryFn: async () => {
      const rates = await client.from('container_rates').select('kind, volume_m3, day_price').eq('company_id', companyId!);
      check(rates.error);
      const rentals: Rental[] = [];
      for (let start = 0; ; start += 1000) {
        const { data, error } = await client.from('container_rentals')
          .select('*, container:containers(number, kind, volume_m3), charges:container_rental_charges(id, from_date, to_date, invoice_id)')
          .eq('company_id', companyId!).order('id').range(start, start + 999);
        check(error);
        rentals.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }
      return { rentals, rates: rates.data ?? [] };
    },
  });
}

export function useSaveRate() {
  const { companyId } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ kind, volume, price }: { kind: string; volume: number | null; price: number | null }) => {
      const key = { kind: kind.trim().toLowerCase(), volume_m3: Number(volume ?? 0) };
      const { error } = price === null
        ? await client.from('container_rates').delete().eq('company_id', companyId!).eq('kind', key.kind).eq('volume_m3', key.volume_m3)
        : await client.from('container_rates').upsert({ ...key, company_id: companyId!, day_price: price });
      check(error);
    },
    onSuccess: () => { toast.success('Priset är sparat.'); void qc.invalidateQueries({ queryKey: ['containers', 'rent'] }); },
    onError: cause => toast.error(cause.message),
  });
}

export type RentalChange = { id: string; startedOn: string; endedOn: string | null; customerId: string | null; dayPrice: number | null; freeDays: number | null; billable: boolean };
export function useAdjustRental() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (change: RentalChange) => check((await client.rpc('adjust_container_rental', {
      p_rental_id: change.id, p_started_on: change.startedOn, p_ended_on: change.endedOn, p_customer_id: change.customerId,
      p_day_price: change.dayPrice, p_free_days: change.freeDays, p_billable: change.billable,
    })).error),
    onSuccess: () => { toast.success('Hyran är sparad.'); void qc.invalidateQueries({ queryKey: ['containers', 'rent'] }); },
  });
}
