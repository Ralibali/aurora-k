import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TERMS_VERSION } from '@/lib/legal';
import RegisterPage from './RegisterPage';

const mocks = vi.hoisted(() => ({ requestAuthEmail: vi.fn() }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ session: null, companyId: null, role: null, loading: false, refreshProfile: vi.fn() }) }));
vi.mock('@/lib/auth-email', () => ({ requestAuthEmail: mocks.requestAuthEmail }));
vi.mock('@/lib/use-page-meta', () => ({ usePageMeta: vi.fn() }));
vi.mock('@/lib/analytics', () => ({ trackEventOnce: vi.fn() }));
vi.mock('@/features/onboarding/registration-service', () => ({ completeCompanyRegistration: vi.fn(), getRegistrationDraft: () => null }));

beforeEach(() => { mocks.requestAuthEmail.mockReset().mockResolvedValue(undefined); });
afterEach(cleanup);

describe('registration form', () => {
  it('prefills an email from navigation state without starting registration', () => {
    render(<MemoryRouter initialEntries={[{ pathname: '/register', state: { email: ' prospect@example.test ' } }]}><RegisterPage /></MemoryRouter>);
    expect(screen.getByLabelText(/^E-postadress/)).toHaveValue('prospect@example.test');
    expect(mocks.requestAuthEmail).not.toHaveBeenCalled();
  });
  it('requires explicit agreement and preserves the verified signup payload', async () => {
    render(<MemoryRouter><RegisterPage /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText(/^Företagsnamn/), { target: { value: ' Teståkeriet AB ' } });
    fireEvent.change(screen.getByLabelText(/^Organisationsnummer/), { target: { value: '556000-0000' } });
    fireEvent.change(screen.getByLabelText(/^Ditt namn/), { target: { value: ' Test Förare ' } });
    fireEvent.change(screen.getByLabelText(/^Telefonnummer/), { target: { value: '0701234567' } });
    fireEvent.change(screen.getByLabelText(/^E-postadress/), { target: { value: 'test@example.test' } });
    fireEvent.change(screen.getByLabelText(/^Lösenord \*/), { target: { value: 'Test-password-123' } });
    fireEvent.change(screen.getByLabelText(/^Bekräfta lösenord/), { target: { value: 'Test-password-123' } });
    const agreement = screen.getByRole('checkbox');
    expect(agreement).not.toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'Starta gratis provperiod' }));
    expect(mocks.requestAuthEmail).not.toHaveBeenCalled();
    expect(agreement).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => expect(agreement).toHaveFocus());
    fireEvent.click(agreement);
    fireEvent.click(screen.getByRole('button', { name: 'Starta gratis provperiod' }));
    await screen.findByRole('heading', { name: 'Bekräfta din e-post' });
    expect(mocks.requestAuthEmail).toHaveBeenCalledOnce();
    expect(mocks.requestAuthEmail).toHaveBeenCalledWith({
      type: 'signup', email: 'test@example.test', password: 'Test-password-123', termsVersion: TERMS_VERSION,
      registration: { companyName: 'Teståkeriet AB', orgNr: '556000-0000', fullName: 'Test Förare', phone: '0701234567' },
    });
  });
});
