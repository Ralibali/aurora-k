import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import type { DriverBreak } from './breaks';

const api = vi.hoisted(() => ({ rows: vi.fn(), rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => {
  const query = { gte: () => query, lt: () => query, order: () => query, range: () => api.rows() };
  return { supabase: { from: () => ({ select: () => query }), rpc: api.rpc } };
});
import { DriverBreaks } from './DriverBreaks';

const show = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><DriverBreaks driverId="d1" /></QueryClientProvider>);

beforeEach(() => { api.rows.mockReset(); api.rpc.mockReset().mockResolvedValue({ data: null, error: null }); });

it('starts a break and stops the same break', async () => {
  api.rows.mockResolvedValueOnce({ data: [], error: null });
  api.rpc.mockImplementationOnce(async (_name: string, args: { p_id: string; p_started_at: string }) => {
    api.rows.mockResolvedValue({ data: [{ id: args.p_id, driver_id: 'd1', started_at: args.p_started_at, ended_at: null } satisfies DriverBreak], error: null });
    return { data: null, error: null };
  });
  show();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Börja rast' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Börja rast' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Avsluta rast' }));
  await waitFor(() => expect(api.rpc).toHaveBeenCalledTimes(2));
  const [started, stopped] = api.rpc.mock.calls.map(call => call[1]);
  expect(started.p_ended_at).toBeNull();
  expect(stopped).toMatchObject({ p_id: started.p_id, p_started_at: started.p_started_at, p_ended_at: expect.any(String) });
});

it('shows why a break was not saved', async () => {
  api.rows.mockResolvedValue({ data: [], error: null });
  api.rpc.mockResolvedValue({ data: null, error: { message: 'TypeError: Failed to fetch' } });
  show();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Börja rast' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Börja rast' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Rasten är inte sparad');
});

it('ignores colleagues and stays hidden until the table exists', async () => {
  api.rows.mockResolvedValueOnce({ data: [{ id: 'x', driver_id: 'd2', started_at: new Date().toISOString(), ended_at: null }], error: null });
  const first = show();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Börja rast' })).toBeEnabled());
  first.unmount();
  api.rows.mockResolvedValue({ data: null, error: { message: "Could not find the table 'public.driver_breaks' in the schema cache" } });
  const { container } = show();
  await waitFor(() => expect(container).toBeEmptyDOMElement());
});
