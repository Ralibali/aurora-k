import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DriverWaitingTimeCard } from './DriverWaitingTimeCard';
import type { WaitingTime } from './waiting-time';

type Callbacks = { onSuccess?: () => void; onError?: (error: Error) => void };
const mock = vi.hoisted(() => ({
  waits: [] as WaitingTime[],
  calls: [] as Record<string, unknown>[],
  outcomes: [] as ('ok' | Error)[],
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('./use-waiting-times', () => ({
  useAssignmentWaitingTimes: () => ({ data: mock.waits, isSuccess: true, isLoading: false, isError: false, error: null }),
  useChangeWaitingTime: () => ({
    isPending: false,
    mutate: (input: Record<string, unknown>, callbacks: Callbacks) => {
      mock.calls.push(input);
      const outcome = mock.outcomes.shift() ?? 'ok';
      if (outcome === 'ok') callbacks.onSuccess?.();
      else callbacks.onError?.(outcome);
    },
  }),
  waitingErrorMessage: (error: unknown) => (error instanceof Error ? error.message : 'Fel'),
}));

const running = (patch: Partial<WaitingTime> = {}): WaitingTime => ({
  id: 'wait-1', company_id: 'c1', assignment_id: 'a1', recorded_by: 'd1', stop_kind: 'delivery', reason: 'recipient_absent', note: '',
  started_at: new Date(Date.now() - 125_000).toISOString(), ended_at: null, billable: true,
  adjusted_by: null, adjusted_at: null, adjustment_note: null, created_at: new Date().toISOString(), ...patch,
});

beforeEach(() => {
  mock.waits = [];
  mock.calls = [];
  mock.outcomes = [];
  window.localStorage.clear();
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
});
afterEach(() => vi.useRealTimers());

describe('driver waiting time', () => {
  it('captures the tap time once and retries an offline start with the same key and time', async () => {
    mock.outcomes = [new Error('Ingen anslutning'), 'ok'];
    render(<DriverWaitingTimeCard assignmentId="a1" canStart />);
    fireEvent.click(screen.getByRole('button', { name: 'Starta väntetid' }));
    fireEvent.click(screen.getByRole('button', { name: 'Leverans' }));
    fireEvent.change(screen.getByLabelText('Anteckning (valfri)'), { target: { value: 'Port 3 stängd' } });
    fireEvent.click(screen.getByRole('button', { name: 'Starta nu' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Ingen anslutning');
    expect(screen.getByText(/Väntetid pågår · Leverans/)).toBeInTheDocument();
    const stored = JSON.parse(window.localStorage.getItem('aurora.waiting.pending.a1') ?? 'null');
    expect(stored).toMatchObject({ type: 'start', stopKind: 'delivery', reason: 'queue', note: 'Port 3 stängd' });

    fireEvent.click(screen.getByRole('button', { name: 'Försök igen' }));
    await waitFor(() => expect(mock.calls).toHaveLength(2));
    expect(mock.calls[1]).toEqual(mock.calls[0]);
    expect(mock.calls[0]).toMatchObject({ type: 'record', assignmentId: 'a1', stopKind: 'delivery', operationId: stored.operationId, startedAt: stored.startedAt });
    expect(window.localStorage.getItem('aurora.waiting.pending.a1')).toBeNull();
  });

  it('shows the live timer for a running wait and stops it with the phone time', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    vi.setSystemTime(new Date('2026-11-30T10:00:00Z'));
    mock.waits = [running({ started_at: '2026-11-30T09:57:55Z' })];
    render(<DriverWaitingTimeCard assignmentId="a1" canStart />);
    expect(screen.getByLabelText('Förfluten väntetid')).toHaveTextContent('2:05');
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(screen.getByLabelText('Förfluten väntetid')).toHaveTextContent('3:05');
    fireEvent.click(screen.getByRole('button', { name: 'Avsluta väntetid' }));
    expect(mock.calls[0]).toEqual({ type: 'stop', assignmentId: 'a1', waitingId: 'wait-1', endedAt: '2026-11-30T10:01:00.000Z' });
    expect(screen.queryByRole('button', { name: 'Starta väntetid' })).not.toBeInTheDocument();
  });

  it('offers a retry for an unconfirmed stop that survived an app restart, and can keep counting', () => {
    mock.waits = [running()];
    window.localStorage.setItem('aurora.waiting.pending.a1', JSON.stringify({ type: 'stop', waitingId: 'wait-1', endedAt: '2026-11-30T10:01:00.000Z' }));
    render(<DriverWaitingTimeCard assignmentId="a1" canStart />);
    expect(screen.getByRole('alert')).toHaveTextContent('inte bekräftad');
    expect(screen.getByText(/Avslutas · Leverans/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Fortsätt räkna' }));
    expect(window.localStorage.getItem('aurora.waiting.pending.a1')).toBeNull();
    expect(screen.getByRole('button', { name: 'Avsluta väntetid' })).toBeInTheDocument();
  });

  it('forgets a stored start that the server already applied', async () => {
    mock.waits = [running({ id: 'op-1', ended_at: new Date().toISOString() })];
    window.localStorage.setItem('aurora.waiting.pending.a1', JSON.stringify({ type: 'start', operationId: 'op-1', stopKind: 'pickup', reason: 'queue', note: '', startedAt: '2026-11-30T09:00:00Z' }));
    render(<DriverWaitingTimeCard assignmentId="a1" canStart />);
    await waitFor(() => expect(window.localStorage.getItem('aurora.waiting.pending.a1')).toBeNull());
    expect(mock.calls).toHaveLength(0);
  });

  it('renders nothing on a closed assignment without waiting time', () => {
    const { container } = render(<DriverWaitingTimeCard assignmentId="a1" canStart={false} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('lists finished waits read-only on a closed assignment', () => {
    mock.waits = [running({ started_at: '2026-11-30T09:05:00Z', ended_at: '2026-11-30T09:50:00Z' })];
    render(<DriverWaitingTimeCard assignmentId="a1" canStart={false} />);
    expect(screen.getByRole('list', { name: 'Registrerade väntetider' })).toHaveTextContent('45 min');
    expect(screen.queryByRole('button', { name: 'Starta väntetid' })).not.toBeInTheDocument();
  });
});
