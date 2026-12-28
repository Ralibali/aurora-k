import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import JoinPage from './JoinPage';

const mocks = vi.hoisted(() => ({ lookup: vi.fn(), joinDriver: vi.fn(), setSession: vi.fn(), refreshProfile: vi.fn() }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ refreshProfile: mocks.refreshProfile }) }));
vi.mock('@/lib/use-page-meta', () => ({ usePageMeta: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: mocks.lookup,
    functions: { invoke: mocks.joinDriver },
    auth: { setSession: mocks.setSession },
  },
}));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.lookup.mockResolvedValue({ data: { id: 'invitation-1', company_id: 'company-1', company_name: 'Teståkeriet AB', role: 'driver', email: 'robin@example.test', name: 'Robin Test' }, error: null });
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

  it('sends an invited office colleague to the workspace', async () => {
    mocks.lookup.mockResolvedValue({ data: { id: 'invitation-2', company_id: 'company-1', company_name: 'Teståkeriet AB', role: 'admin', email: 'anna@example.test', name: 'Anna Kontor' }, error: null });
    mocks.joinDriver.mockResolvedValue({ data: { session: { access_token: 'a', refresh_token: 'b' } }, error: null });
    render(<MemoryRouter initialEntries={['/join?token=office']}><Routes><Route path="/join" element={<JoinPage />} /><Route path="/admin" element={<div>Kontoret redo</div>} /></Routes></MemoryRouter>);
    await screen.findByRole('heading', { name: 'Välkommen till kontoret' });
    expect(screen.getByText('Teståkeriet AB')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Lösenord'), { target: { value: 'Fixture-password-123' } });
    fireEvent.change(screen.getByLabelText('Bekräfta lösenord'), { target: { value: 'Fixture-password-123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Skapa konto och logga in' }));
    await screen.findByText('Kontoret redo');
  });
});
