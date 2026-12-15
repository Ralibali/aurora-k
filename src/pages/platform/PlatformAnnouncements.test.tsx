import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { PlatformAdminGuard } from '@/components/PlatformAdminGuard';
import PlatformAnnouncements from './PlatformAnnouncements';

const mocks = vi.hoisted(() => ({
  load: vi.fn(), companies: vi.fn(), range: vi.fn(),
  auth: { user: { id: 'admin' }, loading: false, error: '', isPlatformAdmin: true, retrySession: vi.fn() },
}));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => mocks.auth }));
vi.mock('@/components/PlatformAdminLayout', () => ({ PlatformLayout: ({ children }: { children: ReactNode }) => children }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: (table: string) => {
    const query = {
      select: () => query,
      order: () => query,
      range: (start: number, end: number) => { mocks.range(start, end); return query; },
      abortSignal: table === 'companies' ? mocks.companies : mocks.load,
    };
    return query;
  },
} }));

function show() {
  render(<MemoryRouter><QueryClientProvider client={new QueryClient()}>
    <PlatformAdminGuard><PlatformAnnouncements /></PlatformAdminGuard>
  </QueryClientProvider></MemoryRouter>);
}

const row = { id: 'a', title: 'Leveransstatus', message: 'Test', active: true, created_at: '2026-10-10', type: 'update', target: 'all' };
beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.error = '';
});
afterEach(cleanup);

describe('platform announcements', () => {
  it('shows loading and a retryable error instead of an empty list when the request fails', async () => {
    mocks.load.mockResolvedValueOnce({ error: new Error('timeout') }).mockResolvedValueOnce({ data: [], error: null });
    show();
    expect(screen.getByRole('status')).toHaveTextContent('Hämtar systemmeddelanden');
    expect(await screen.findByRole('alert')).toHaveTextContent('kunde inte hämtas');
    expect(screen.queryByText(/Inga systemmeddelanden/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Försök igen' }));
    expect(await screen.findByText(/Inga systemmeddelanden/)).toBeInTheDocument();
    expect(mocks.companies).not.toHaveBeenCalled();
  });

  it('pages history and only requests names for targeted messages', async () => {
    mocks.load.mockResolvedValueOnce({ data: Array.from({ length: 25 }, (_, id) => ({ ...row, id })) })
      .mockResolvedValueOnce({ data: [{ ...row, target: 'company-a' }] });
    mocks.companies.mockResolvedValue({ data: [{ id: 'company-a', name: 'Testbolag' }] });
    show();
    const next = await screen.findByRole('button', { name: 'Visa fler meddelanden' });
    expect(mocks.companies).not.toHaveBeenCalled();
    fireEvent.click(next);
    expect(await screen.findByText('Testbolag')).toBeInTheDocument();
    expect(mocks.range.mock.calls).toEqual([[0, 24], [25, 49]]);
    expect(screen.getAllByRole('switch', { name: 'Visa meddelandet Leveransstatus' })).toHaveLength(26);
  });

  it('blocks access during a profile error and offers a fresh permission check', () => {
    mocks.auth.error = 'Kontouppgifterna kunde inte hämtas.';
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Försök igen' }));
    expect(mocks.auth.retrySession).toHaveBeenCalledOnce();
    expect(mocks.load).not.toHaveBeenCalled();
  });
});
