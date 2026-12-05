import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import JoinPage from './JoinPage';

const mocks = vi.hoisted(() => ({ lookup: vi.fn(), company: vi.fn(), joinDriver: vi.fn(), setSession: vi.fn(), refreshProfile: vi.fn() }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ refreshProfile: mocks.refreshProfile }) }));
vi.mock('@/lib/use-page-meta', () => ({ usePageMeta: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: mocks.lookup,
    from: () => ({ select: () => ({ eq: () => ({ single: mocks.company }) }) }),
    functions: { invoke: mocks.joinDriver },
    auth: { setSession: mocks.setSession },
  },
}));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.lookup.mockResolvedValue({ data: { id: 'invitation-1', company_id: 'company-1', email: 'robin@example.test', name: 'Robin Test' }, error: null });
  mocks.company.mockResolvedValue({ data: { name: 'Teståkeriet AB' }, error: null });
  mocks.setSession.mockResolvedValue({ error: null });
  mocks.refreshProfile.mockResolvedValue(undefined);
});
afterEach(cleanup);

describe('driver invitation', () => {
  it('keeps entered details after a server error and retries the same invitation payload', async () => {
    mocks.joinDriver
      .mockResolvedValueOnce({ data: null, error: { context: { json: async () => ({ error: 'Tillfälligt serverfel. Försök igen.' }) } } })
      .mockResolvedValueOnce({ data: { session: { access_token: 'fixture-access', refresh_token: 'fixture-refresh' } }, error: null });
    render(<MemoryRouter initialEntries={['/join?token=fixture-invitation']}><Routes><Route path="/join" element={<JoinPage />} /><Route path="/driver" element={<div>Förarvy redo</div>} /></Routes></MemoryRouter>);

    await screen.findByRole('heading', { name: 'Välkommen som förare' });
    fireEvent.change(screen.getByLabelText('Ditt namn'), { target: { value: ' Robin Förare ' } });
    fireEvent.change(screen.getByLabelText('Lösenord'), { target: { value: 'Fixture-password-123' } });
    fireEvent.change(screen.getByLabelText('Bekräfta lösenord'), { target: { value: 'Fixture-password-123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Skapa konto och logga in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Tillfälligt serverfel. Försök igen.');
    expect(screen.getByLabelText('Ditt namn')).toHaveValue(' Robin Förare ');
    expect(screen.getByLabelText('E-post')).toHaveValue('robin@example.test');
    expect(screen.getByLabelText('Lösenord')).toHaveValue('Fixture-password-123');
    expect(screen.getByLabelText('Bekräfta lösenord')).toHaveValue('Fixture-password-123');
    expect(mocks.setSession).not.toHaveBeenCalled();
    expect(mocks.refreshProfile).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Försök igen' }));
    await screen.findByText('Förarvy redo');
    const payload = { body: { token: 'fixture-invitation', name: ' Robin Förare ', password: 'Fixture-password-123' } };
    expect(mocks.joinDriver).toHaveBeenCalledTimes(2);
    expect(mocks.joinDriver).toHaveBeenNthCalledWith(1, 'join-driver', payload);
    expect(mocks.joinDriver).toHaveBeenNthCalledWith(2, 'join-driver', payload);
    expect(mocks.setSession).toHaveBeenCalledExactlyOnceWith({ access_token: 'fixture-access', refresh_token: 'fixture-refresh' });
    expect(mocks.refreshProfile).toHaveBeenCalledOnce();
  });
});
