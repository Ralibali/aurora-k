import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DriverProfile from './DriverProfile';

const mocks = vi.hoisted(() => ({ profile: vi.fn(), update: vi.fn(), eq: vi.fn(), password: vi.fn(), signOut: vi.fn() }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'driver-1', email: 'robin@example.test' }, signOut: mocks.signOut }) }));
vi.mock('@/hooks/useDriverSettings', () => ({ useEffectiveDriverSettings: () => ({ data: { show_availability_toggle: true } }) }));
vi.mock('@/hooks/useData', async () => {
  const { useQuery } = await import('@tanstack/react-query');
  return { useProfile: (id: string) => useQuery({ queryKey: ['profiles', id], queryFn: mocks.profile }) };
});
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => ({ update: mocks.update }), auth: { updateUser: mocks.password } } }));
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));

const profile = { id: 'driver-1', full_name: 'Robin Test', email: 'robin@example.test', is_available: true };
const clients: QueryClient[] = [];
function renderProfile() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  clients.push(client);
  render(<QueryClientProvider client={client}><MemoryRouter><DriverProfile /></MemoryRouter></QueryClientProvider>);
  return client;
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.profile.mockResolvedValue(profile);
  mocks.update.mockImplementation(() => ({ eq: mocks.eq }));
  mocks.eq.mockResolvedValue({ error: null });
  mocks.password.mockResolvedValue({ error: null });
});
afterEach(() => { cleanup(); clients.splice(0).forEach(client => client.clear()); });

describe('driver profile recovery', () => {
  it('keeps the confirmed availability after failure and refreshes the correct profile after retry', async () => {
    let serverAvailable = true;
    mocks.profile.mockImplementation(async () => ({ ...profile, is_available: serverAvailable }));
    mocks.eq.mockRejectedValueOnce(new Error('Network failed')).mockImplementation(async () => {
      serverAvailable = false;
      return { error: null };
    });
    const client = renderProfile();
    await screen.findByRole('heading', { name: 'Robin Test' });
    const toggle = screen.getByRole('switch', { name: 'Tillgänglighetsstatus' });
    fireEvent.click(toggle);
    expect(await screen.findByRole('alert')).toHaveTextContent('Din status kunde inte sparas');
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(toggle).toBeEnabled();

    fireEvent.click(toggle);
    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'false'));
    expect(mocks.update).toHaveBeenNthCalledWith(1, { is_available: false });
    expect(mocks.update).toHaveBeenNthCalledWith(2, { is_available: false });
    expect(mocks.eq).toHaveBeenLastCalledWith('id', 'driver-1');
    expect(client.getQueryData(['profiles', 'driver-1'])).toEqual({ ...profile, is_available: false });
  });

  it('preserves both password fields after a rejected request and unlocks retry', async () => {
    mocks.password.mockRejectedValueOnce(new Error('Network failed')).mockResolvedValueOnce({ error: null });
    renderProfile();
    await screen.findByRole('heading', { name: 'Robin Test' });
    fireEvent.change(screen.getByLabelText('Nytt lösenord'), { target: { value: 'Fixture-password-123' } });
    fireEvent.change(screen.getByLabelText('Bekräfta lösenord'), { target: { value: 'Fixture-password-123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Spara nytt lösenord' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Lösenordet kunde inte sparas');
    expect(screen.getByLabelText('Nytt lösenord')).toHaveValue('Fixture-password-123');
    expect(screen.getByLabelText('Bekräfta lösenord')).toHaveValue('Fixture-password-123');
    expect(screen.getByRole('button', { name: 'Spara nytt lösenord' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'Spara nytt lösenord' }));
    await waitFor(() => expect(screen.getByLabelText('Nytt lösenord')).toHaveValue(''));
    expect(mocks.password).toHaveBeenCalledTimes(2);
    expect(mocks.password).toHaveBeenLastCalledWith({ password: 'Fixture-password-123' });
  });
});
