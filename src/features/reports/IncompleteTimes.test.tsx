import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IncompleteTimes } from './IncompleteTimes';

const query = vi.hoisted(() => ({
  select: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  in: vi.fn().mockReturnThis(),
  order: vi.fn(),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => query } }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ companyId: 'company', user: { id: 'user' } }) }));

function mount(driverView = false, showHours = true) {
  const job = {
    id: 'id', title: 'Leverans', status: 'completed', actual_stop: null,
    scheduled_start: '2026-12-15T07:30:00Z', actual_start: '2026-12-15T08:30:00Z',
  };
  return render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <IncompleteTimes jobs={[job]} driverView={driverView} showHours={showHours} />
    </QueryClientProvider>
  </MemoryRouter>);
}

describe('Tid att kontrollera', () => {
  beforeEach(() => vi.clearAllMocks());
  it('hämtar bara företagets Klar-händelser för valda uppdrag och märker uppskattad tid', async () => {
    query.order.mockResolvedValue({ data: [
      { assignment_id: 'id', created_at: '2026-12-15T10:00:00Z' },
      { assignment_id: 'id', created_at: '2026-12-15T09:00:00Z' },
    ] });
    mount();
    expect(await screen.findByText('Uppskattad tid från körstart till Klar: 1,5 h')).toBeVisible();
    expect(screen.getByText(/ingår inte i timsumman/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Leverans' })).toHaveAttribute('href', '/admin/assignments/id');
    expect(query.eq).toHaveBeenCalledWith('company_id', 'company');
    expect(query.eq).toHaveBeenCalledWith('action', 'status_changed');
    expect(query.eq).toHaveBeenCalledWith('new_value', 'completed');
    expect(query.in).toHaveBeenCalledWith('assignment_id', ['id']);
  });

  it('visar ingen uppskattning när visning av timmar är avstängd för föraren', () => {
    mount(true, false);
    expect(query.select).not.toHaveBeenCalled();
    expect(screen.getByText('Stopptid saknas')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Leverans' })).toHaveAttribute('href', '/driver/assignments/id');
  });
});
