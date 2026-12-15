import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SubscriptionTab from './SubscriptionTab';

const mocks = vi.hoisted(() => ({ single: vi.fn(), select: vi.fn(), invoke: vi.fn() }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ companyId: 'company-a', loading: false }) }));
vi.mock('@/lib/analytics', () => ({ trackEventOnce: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: () => ({ select: (columns: string) => {
    mocks.select(columns);
    return { eq: () => ({ abortSignal: () => ({ single: mocks.single }) }) };
  } }),
  functions: { invoke: mocks.invoke },
} }));
afterEach(cleanup);

describe('subscription terms', () => {
  it('uses the company trial deadline and shows the full offer before opening checkout', async () => {
    mocks.single.mockResolvedValueOnce({ data: { subscription_status: 'trialing', trial_ends_at: new Date(Date.now() + 2.5 * 86400000).toISOString() } });
    render(<SubscriptionTab />);
    expect(await screen.findByText('3 dagar kvar av provperioden')).toBeInTheDocument();
    expect(mocks.select).toHaveBeenCalledWith('subscription_status, trial_ends_at');
    expect(screen.getByText('449 kr')).toBeInTheDocument();
    expect(screen.getByText(/Startavgift 3 500 kr en gång/)).toBeInTheDocument();
    expect(screen.getByText(/Obegränsat antal förare/)).toBeInTheDocument();
    expect(screen.getByText(/betalperiodens slut/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Läs allmänna villkor' })).toHaveAttribute('href', '/villkor');
    expect(screen.getByRole('button', { name: 'Till betalning' })).toBeEnabled();
    expect(mocks.invoke).not.toHaveBeenCalled();
  });

  it('sends active subscribers to management without showing stale trial dates', async () => {
    mocks.single.mockResolvedValueOnce({ data: { subscription_status: 'active', trial_ends_at: '2026-01-01' } });
    render(<SubscriptionTab />);
    expect(await screen.findByRole('button', { name: 'Öppna Stripe' })).toBeEnabled();
    expect(screen.queryByText(/Provperioden/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Till betalning' })).not.toBeInTheDocument();
  });
});
