import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { DriverBreak } from './breaks';

type Failure = { message: string; code?: string };
type Result<T> = PromiseLike<{ data: T | null; error: Failure | null }>;
// Keep the new schema boundary local; the managed generated types are not edited by hand.
const client = supabase as unknown as {
  from(name: 'driver_breaks'): { select(columns: string): { gte(column: string, value: string): { lt(column: string, value: string): { order(column: string): { order(column: string): { range(from: number, to: number): Result<DriverBreak[]> } } } } } };
  rpc(name: 'save_driver_break' | 'delete_driver_break', args: Record<string, unknown>): Result<unknown>;
};

const schemaMissing = (error: Failure) => /driver_break/.test(error.message) && /schema cache|does not exist|Could not find/i.test(error.message);
const errorText = (error: Failure) => /Failed to fetch|NetworkError|Load failed/i.test(error.message)
  ? 'Ingen anslutning. Rasten är inte sparad. Försök igen eller lägg till den i efterhand.'
  : error.message || 'Rasten kunde inte sparas. Försök igen.';

/** Breaks that started in [from, to). RLS gives a driver their own and the office all. Null until the migration has run. */
export function useBreaks(from: string, to: string) {
  return useQuery<DriverBreak[] | null>({
    queryKey: ['driver-breaks', from, to],
    queryFn: async () => {
      const rows: DriverBreak[] = [];
      for (let start = 0; ; start += 1000) {
        const { data, error } = await client.from('driver_breaks').select('id,driver_id,started_at,ended_at')
          .gte('started_at', from).lt('started_at', to).order('started_at').order('id').range(start, start + 999);
        if (error && schemaMissing(error)) return null;
        if (error) throw new Error(errorText(error));
        rows.push(...(data ?? []));
        if (!data || data.length < 1000) return rows;
      }
    },
  });
}

export type BreakChange = { type: 'save'; id: string; startedAt: string; endedAt?: string } | { type: 'delete'; id: string };

export function useChangeBreak() {
  const queries = useQueryClient();
  return useMutation({
    mutationFn: async (change: BreakChange) => {
      const { error } = await (change.type === 'delete'
        ? client.rpc('delete_driver_break', { p_id: change.id })
        : client.rpc('save_driver_break', { p_id: change.id, p_started_at: change.startedAt, p_ended_at: change.endedAt ?? null }));
      if (error) throw new Error(errorText(error));
    },
    onSettled: () => queries.invalidateQueries({ queryKey: ['driver-breaks'] }),
  });
}
