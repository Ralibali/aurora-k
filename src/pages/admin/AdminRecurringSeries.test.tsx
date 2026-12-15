import type { ReactNode } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AdminRecurringSeries from './AdminRecurringSeries';

const mocks = vi.hoisted(() => ({
  invoke: vi.fn(), series: vi.fn(), logs: vi.fn(), scope: vi.fn(), update: vi.fn(),
  success: vi.fn(), error: vi.fn(), manual: vi.fn(),
}));
vi.mock('@/features/recurring/manual-generation', async importOriginal => ({
  ...await importOriginal<typeof import('@/features/recurring/manual-generation')>(), createManually: mocks.manual,
}));
vi.mock('@/components/AdminLayout', () => ({ AdminLayout: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ companyId: 'company-a', role: 'admin' }) }));
vi.mock('@/hooks/useData', () => ({ useCustomers: () => ({ data: [] }), useDrivers: () => ({ data: [] }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  functions: { invoke: mocks.invoke },
  from: (table: string) => ({
    update: mocks.update,
    select: () => ({
      eq: (key: string, value: string) => {
        mocks.scope(table, key, value);
        return { order: table === 'recurring_assignment_series' ? mocks.series : () => ({ limit: mocks.logs }) };
      },
    }),
  }),
} }));

const legacyError = 'there is no unique or exclusion constraint matching the ON CONFLICT specification';
const series = {
  id: 'series-a', company_id: 'company-a', updated_at: 'version', title: 'Morgontur', frequency: 'daily', active: true, scheduled_time: '13:45:00',
  priority: 'normal', start_date: '2026-12-15', address: 'Test', duration_minutes: 60,
  customer_id: 'customer-a', assigned_driver_id: 'driver-a',
};
const history = {
  id: 'run-a', started_at: '2026-12-15T08:00:00Z', triggered_by: 'admin', status: 'error',
  generated: 0, considered: 14, series_count: 1, error: legacyError,
};

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><AdminRecurringSeries /></QueryClientProvider>);
  return client;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  mocks.series.mockResolvedValue({ data: [series], error: null });
  mocks.logs.mockResolvedValue({ data: [], error: null });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('Återkommande uppdrag', () => {
  it('updates tenant history immediately after non-2xx, translating both current and historic database errors', async () => {
    mocks.logs.mockResolvedValueOnce({ data: [], error: null }).mockResolvedValue({ data: [history], error: null });
    mocks.invoke.mockResolvedValue({ error: {
      message: 'Edge Function returned a non-2xx status code',
      context: new Response(JSON.stringify({ error: legacyError }), { status: 500 }),
    } });
    const client = show();
    await screen.findByText('Det finns ingen sparad historik ännu.');
    fireEvent.click(await screen.findByRole('button', { name: 'Generera nu: Morgontur' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('systemfel');
    expect(await screen.findByText('Senaste fel')).toBeInTheDocument();
    expect(screen.getAllByText(/systemfel/)).toHaveLength(2);
    expect(mocks.invoke).toHaveBeenCalledWith('generate-recurring-assignments', { body: { horizon_days: 14, series_id: 'series-a' } });
    expect(mocks.error).toHaveBeenCalledWith(expect.stringContaining('systemfel'));
    expect(mocks.logs).toHaveBeenCalledTimes(2);
    expect(mocks.scope).toHaveBeenCalledWith('recurring_generation_runs', 'company_id', 'company-a');
    expect(client.getQueryData(['recurring-generation-runs', 'company-a'])).toEqual([history]);
    expect(document.body).not.toHaveTextContent(/Inga fel|constraint|non-2xx|Codemagic|cron|Idempotens/i);
  });

  it('requires a separate admin click for the failed series and identifies manual results', async () => {
    mocks.invoke.mockResolvedValue({ error: { context: new Response(JSON.stringify({ error: legacyError }), { status: 500 }) } });
    mocks.manual.mockResolvedValue({ message: 'Ett uppdrag skapades manuellt.' });
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Generera nu: Morgontur' }));
    const button = await screen.findByRole('button', { name: /Skapa manuellt/ });
    expect(mocks.manual).not.toHaveBeenCalled();
    fireEvent.click(button);
    expect(await screen.findByRole('status')).toHaveTextContent('visas inte i serverns historik');
    expect(mocks.manual).toHaveBeenCalledWith(series);
    expect(screen.queryByRole('button', { name: /Skapa manuellt/ })).toBeNull();
  });

  it.each([401, 403, 503, 0])('never offers manual creation for unrelated errors %d', async status => {
    mocks.invoke.mockResolvedValue({ error: status ? { context: new Response(JSON.stringify({ error: legacyError }), { status }) } : new Error('offline') });
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Generera nu: Morgontur' }));
    await screen.findByRole('alert');
    expect(screen.queryByRole('button', { name: /Skapa manuellt/ })).toBeNull();
    expect(mocks.manual).not.toHaveBeenCalled();
  });

  it('distinguishes existing assignments from a new generation and warns when history could not be saved', async () => {
    mocks.invoke.mockResolvedValue({ data: { generated: 0, considered: 14, logged: false } });
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Generera nu: Morgontur' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Historiken kunde inte uppdateras.');
    expect(mocks.success).toHaveBeenCalledWith('Alla uppdrag för perioden finns redan.');
    await waitFor(() => expect(mocks.logs).toHaveBeenCalledTimes(2));
  });

  it('shows a loading failure separately from an empty history and disables inactive series', async () => {
    mocks.series.mockResolvedValue({ data: [{ ...series, active: false }], error: null });
    mocks.logs.mockResolvedValue({ data: null, error: new Error('raw database failure') });
    show();
    expect(await screen.findByRole('alert')).toHaveTextContent('Kunde inte hämta historiken.');
    expect(await screen.findByRole('button', { name: 'Generera nu: Morgontur' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /alla aktiva serier/ })).toBeDisabled();
    expect(document.body).not.toHaveTextContent(/Inga fel|ingen sparad historik|raw database/);
  });

  it('prevents reversed and malformed optional dates, and uses 24-hour times', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Redigera Morgontur' }));
    expect(screen.getByLabelText('Starttid')).toHaveValue('13:45');
    const end = screen.getByLabelText('Slutdatum (valfritt)');
    const save = screen.getByRole('button', { name: 'Spara' });
    expect(save).toBeEnabled();
    fireEvent.change(end, { target: { value: '2026-12-14' } });
    expect(save).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('Slutdatum får inte vara före startdatum.');
    fireEvent.change(end, { target: { value: '202609-12-14' } });
    fireEvent.click(save);
    expect(end).toBeInvalid();
    expect(mocks.update).not.toHaveBeenCalled();
    fireEvent.change(end, { target: { value: '2026-12-16' } });
    expect(end).toBeValid();
    expect(save).toBeEnabled();
  });
});
