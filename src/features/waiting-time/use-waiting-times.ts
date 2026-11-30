import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { WaitingReason, WaitingStopKind, WaitingTime } from './waiting-time';

type Result<T> = Promise<{ data: T | null; error: { message: string } | null }>;
type Rows = { order(column: string, options?: { ascending?: boolean }): Result<WaitingTime[]> } & PromiseLike<{ data: WaitingTime[] | null; error: { message: string } | null }>;

// Keep the new schema boundary local; the managed generated types are not edited by hand.
const client = supabase as unknown as {
  from(name: 'assignment_waiting_times'): {
    select(columns: string): {
      eq(column: 'assignment_id', value: string): Rows;
      is(column: 'ended_at', value: null): Rows;
      gte(column: 'started_at', value: string): { lt(column: 'started_at', value: string): { order(column: string, options?: { ascending?: boolean }): { range(from: number, to: number): Result<WaitingTime[]> } } };
      in(column: 'assignment_id', values: string[]): { order(column: string, options?: { ascending?: boolean }): { range(from: number, to: number): Result<WaitingTime[]> } };
    };
  };
  rpc(name: 'record_assignment_waiting' | 'stop_assignment_waiting' | 'adjust_assignment_waiting', args: Record<string, unknown>): Result<WaitingTime>;
};

const errorText = (error: unknown) => error instanceof Error ? error.message : typeof error === 'object' && error && 'message' in error ? String((error as { message: unknown }).message) : '';

/** True when migration 0003 is not deployed yet: the frontend can be published before the backend. */
export function isWaitingSchemaMissing(error: unknown) {
  const message = errorText(error);
  return /assignment_waiting_times|record_assignment_waiting|stop_assignment_waiting|adjust_assignment_waiting/.test(message)
    && /schema cache|does not exist|Could not find/i.test(message);
}

/** Turns database and network errors into messages a driver or admin can act on. */
export function waitingErrorMessage(error: unknown) {
  const message = errorText(error);
  if (isWaitingSchemaMissing(error)) return 'Väntetid är inte aktiverad i systemet ännu. Kontakta administratören.';
  if (/Failed to fetch|NetworkError|network|Load failed/i.test(message)) return 'Ingen anslutning. Tiden är sparad i telefonen – försök igen när du har täckning.';
  return message || 'Väntetiden kunde inte sparas. Försök igen.';
}

export const waitingQueryKey = (assignmentId: string | undefined) => ['assignment-waiting-times', assignmentId] as const;

/** Resolves to null while the waiting-time schema is not deployed, so callers can hide the feature. */
export function useAssignmentWaitingTimes(assignmentId: string | undefined, options: { refetchInterval?: number } = {}) {
  return useQuery<WaitingTime[] | null>({
    queryKey: waitingQueryKey(assignmentId),
    enabled: !!assignmentId,
    refetchInterval: options.refetchInterval,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await client.from('assignment_waiting_times').select('*').eq('assignment_id', assignmentId as string).order('started_at', { ascending: true });
      if (error && isWaitingSchemaMissing(error)) return null;
      if (error) throw new Error(waitingErrorMessage(error));
      return data ?? [];
    },
  });
}

/** Running waits in the company (RLS scopes the rows), for the dispatch overview. */
export function useRunningWaits(enabled = true) {
  return useQuery<WaitingTime[] | null>({
    queryKey: ['assignment-waiting-times', 'running'],
    enabled,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await client.from('assignment_waiting_times').select('*').is('ended_at', null).order('started_at', { ascending: true });
      if (error && isWaitingSchemaMissing(error)) return null;
      if (error) throw new Error(waitingErrorMessage(error));
      return data ?? [];
    },
  });
}

/** Company waits that started in [from, to), for reports. Null while the schema is not deployed. */
export function useCompanyWaits(from: string, to: string) {
  return useQuery<WaitingTime[] | null>({
    queryKey: ['assignment-waiting-times', 'period', from, to],
    staleTime: 60_000,
    queryFn: async () => {
      const rows: WaitingTime[] = [];
      for (let start = 0; ; start += 1000) {
        const { data, error } = await client.from('assignment_waiting_times').select('*').gte('started_at', from).lt('started_at', to)
          .order('id').range(start, start + 999);
        if (error && isWaitingSchemaMissing(error)) return null;
        if (error) throw new Error(waitingErrorMessage(error));
        rows.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }
      return rows;
    },
  });
}

/** Batched loader for invoicing; paginates so the API row limit never drops a wait. No schema yet means no waits. */
export async function loadWaitingTimes(assignmentIds: string[]) {
  const rows: WaitingTime[] = [];
  const ids = [...new Set(assignmentIds)];
  for (let chunk = 0; chunk < ids.length; chunk += 100) {
    for (let start = 0; ; start += 1000) {
      const { data, error } = await client.from('assignment_waiting_times').select('*')
        .in('assignment_id', ids.slice(chunk, chunk + 100)).order('id').range(start, start + 999);
      if (error && isWaitingSchemaMissing(error)) return [];
      if (error) throw new Error(waitingErrorMessage(error));
      if (!data) throw new Error('Väntetiderna kunde inte hämtas. Försök igen.');
      rows.push(...data);
      if (data.length < 1000) break;
    }
  }
  return rows;
}

export type RecordWaitingInput = {
  operationId: string;
  assignmentId: string;
  stopKind: WaitingStopKind;
  reason: WaitingReason;
  startedAt: string;
  endedAt?: string | null;
  note?: string;
};

export type WaitingChange =
  | ({ type: 'record' } & RecordWaitingInput)
  | { type: 'stop'; assignmentId: string; waitingId: string; endedAt: string }
  | { type: 'adjust'; assignmentId: string; waitingId: string; startedAt: string; endedAt: string; billable: boolean; note: string };

export async function changeWaitingTime(input: WaitingChange) {
  const request = input.type === 'record'
    ? client.rpc('record_assignment_waiting', {
      p_operation_id: input.operationId, p_assignment_id: input.assignmentId, p_stop_kind: input.stopKind, p_reason: input.reason,
      p_started_at: input.startedAt, p_ended_at: input.endedAt ?? null, p_note: (input.note ?? '').trim(),
    })
    : input.type === 'stop'
      ? client.rpc('stop_assignment_waiting', { p_waiting_id: input.waitingId, p_ended_at: input.endedAt })
      : client.rpc('adjust_assignment_waiting', {
        p_waiting_id: input.waitingId, p_started_at: input.startedAt, p_ended_at: input.endedAt, p_billable: input.billable, p_note: input.note.trim(),
      });
  const { data, error } = await request;
  if (error) throw new Error(waitingErrorMessage(error));
  if (!data) throw new Error('Väntetiden kunde inte bekräftas. Försök igen.');
  return data;
}

export function useChangeWaitingTime() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: changeWaitingTime,
    onSuccess: (_data, input) => {
      void qc.invalidateQueries({ queryKey: waitingQueryKey(input.assignmentId) });
      void qc.invalidateQueries({ queryKey: ['assignment-waiting-times', 'running'] });
      void qc.invalidateQueries({ queryKey: ['assignment_logs', input.assignmentId] });
      void qc.invalidateQueries({ queryKey: ['invoice-extras'] });
    },
  });
}
