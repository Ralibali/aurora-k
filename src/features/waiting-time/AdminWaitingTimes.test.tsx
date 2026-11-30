import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { AdminWaitingTimes } from './AdminWaitingTimes';
import { parseWaitingTerms } from './waiting-time';
import type { WaitingTime } from './waiting-time';

type Callbacks = { onSuccess?: () => void; onError?: (error: Error) => void };
const mock = vi.hoisted(() => ({ waits: [] as WaitingTime[], calls: [] as Record<string, unknown>[] }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/hooks/useData', () => ({ useUpdateCustomer: () => ({ mutate: vi.fn(), isPending: false }) }));
vi.mock('./use-waiting-times', () => ({
  useAssignmentWaitingTimes: () => ({ data: mock.waits, isSuccess: true, isLoading: false, isError: false, error: null }),
  useChangeWaitingTime: () => ({
    isPending: false,
    mutate: (input: Record<string, unknown>, callbacks: Callbacks) => { mock.calls.push(input); callbacks.onSuccess?.(); },
  }),
  waitingErrorMessage: (error: unknown) => (error instanceof Error ? error.message : 'Fel'),
}));

const wait = (patch: Partial<WaitingTime> = {}): WaitingTime => ({
  id: 'w1', company_id: 'c1', assignment_id: 'a1', recorded_by: 'd1', stop_kind: 'pickup', reason: 'queue', note: 'Kö vid port 2',
  started_at: '2026-11-30T09:05:00Z', ended_at: '2026-11-30T09:50:00Z', billable: true,
  adjusted_by: null, adjusted_at: null, adjustment_note: null, created_at: '2026-11-30T09:05:00Z', ...patch,
});
const pricedCustomer = { id: 'c1', waiting_price_per_hour: 600, waiting_free_minutes: 15, waiting_billing_increment_minutes: 15 };

beforeEach(() => {
  mock.waits = [];
  mock.calls = [];
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
});

describe('admin waiting time review', () => {
  it('shows billable totals from the customer terms and flags running and adjusted waits', () => {
    mock.waits = [
      wait(),
      wait({ id: 'w2', stop_kind: 'delivery', started_at: '2026-11-30T12:00:00Z', ended_at: null }),
      wait({ id: 'w3', started_at: '2026-11-30T08:00:00Z', ended_at: '2026-11-30T09:00:00Z', billable: false, adjusted_at: '2026-11-30T13:00:00Z', adjusted_by: 'admin', adjustment_note: 'Kundens fel' }),
    ];
    render(<AdminWaitingTimes assignmentId="a1" customer={pricedCustomer} invoiced={false} cancelled={false} />);
    const section = screen.getByRole('region', { name: 'Väntetid' });
    expect(section).toHaveTextContent('30 min debiteras');
    expect(section).toHaveTextContent(/300,00\s*kr/);
    expect(within(section).getByText('Pågår')).toBeInTheDocument();
    expect(within(section).getByText('Debiteras ej')).toBeInTheDocument();
    expect(within(section).getByText('Justering: Kundens fel')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Avsluta nu' }));
    expect(mock.calls[0]).toMatchObject({ type: 'stop', assignmentId: 'a1', waitingId: 'w2' });
  });

  it('explains that unpriced customers are not invoiced for waiting', () => {
    mock.waits = [wait()];
    render(<AdminWaitingTimes assignmentId="a1" customer={{ id: 'c1' }} invoiced={false} cancelled={false} />);
    expect(screen.getByText(/inget väntetidspris/)).toBeInTheDocument();
    expect(screen.queryByText(/debiteras ·/)).not.toBeInTheDocument();
  });

  it('requires a reason before an adjustment is saved', () => {
    mock.waits = [wait()];
    render(<AdminWaitingTimes assignmentId="a1" customer={pricedCustomer} invoiced={false} cancelled={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Justera' }));
    fireEvent.click(screen.getByLabelText('Debiteras kunden'));
    fireEvent.click(screen.getByRole('button', { name: 'Spara justering' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Beskriv varför');
    expect(mock.calls).toHaveLength(0);
    fireEvent.change(screen.getByLabelText('Orsak till justeringen'), { target: { value: 'Kunden bjöd på väntan' } });
    fireEvent.click(screen.getByRole('button', { name: 'Spara justering' }));
    expect(mock.calls[0]).toMatchObject({ type: 'adjust', waitingId: 'w1', billable: false, note: 'Kunden bjöd på väntan' });
  });

  it('records a finished wait on behalf of the driver with one operation key', () => {
    render(<AdminWaitingTimes assignmentId="a1" customer={pricedCustomer} invoiced={false} cancelled={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Registrera väntetid' }));
    fireEvent.click(screen.getByRole('button', { name: 'Registrera' }));
    expect(screen.getByRole('alert')).toHaveTextContent('både start- och sluttid');
    fireEvent.change(screen.getByLabelText('Start'), { target: { value: '2026-11-30T10:00' } });
    fireEvent.change(screen.getByLabelText('Slut'), { target: { value: '2026-11-30T10:40' } });
    fireEvent.click(screen.getByRole('button', { name: 'Registrera' }));
    expect(mock.calls[0]).toMatchObject({ type: 'record', assignmentId: 'a1', stopKind: 'pickup', reason: 'queue', startedAt: '2026-11-30T09:00:00.000Z', endedAt: '2026-11-30T09:40:00.000Z' });
    expect(mock.calls[0].operationId).toEqual(expect.any(String));
  });

  it('locks invoiced assignments', () => {
    mock.waits = [wait()];
    render(<AdminWaitingTimes assignmentId="a1" customer={pricedCustomer} invoiced cancelled={false} />);
    expect(screen.getByText(/fakturerat. Väntetiden är låst/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Justera' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Registrera väntetid' })).not.toBeInTheDocument();
  });
});

describe('customer waiting terms', () => {
  it('accepts an empty price as not invoiced and validates whole minutes', () => {
    expect(parseWaitingTerms('', '15', '15')).toEqual({ error: null, value: { waiting_price_per_hour: null, waiting_free_minutes: 15, waiting_billing_increment_minutes: 15 } });
    expect(parseWaitingTerms('650,50', '0', '1').value).toEqual({ waiting_price_per_hour: 650.5, waiting_free_minutes: 0, waiting_billing_increment_minutes: 1 });
    expect(parseWaitingTerms('-1', '15', '15').error).toContain('timpris');
    expect(parseWaitingTerms('600', '7,5', '15').error).toContain('Fri väntetid');
    expect(parseWaitingTerms('600', '15', '0').error).toContain('1–60');
    expect(parseWaitingTerms('600', '', '15').error).toContain('Fri väntetid');
  });
});
