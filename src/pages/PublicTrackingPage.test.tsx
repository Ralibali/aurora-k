import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PublicTrackingPage from './PublicTrackingPage';

const mocks = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock('@/lib/supabase-url', () => ({ fetchSupabaseFunction: (...args: unknown[]) => mocks.fetch(...args) }));

const response = {
  assignment: {
    title: 'Leverans till verkstaden', status: 'active', pickupAddress: 'Terminalen', deliveryAddress: 'Verkstaden',
    scheduledStart: '2026-09-08T08:00:00Z', actualStart: '2026-09-08T08:10:00Z',
    arrivedAt: null, etaAt: '2026-09-08T10:00:00Z', actualStop: null,
  },
  driver: null, location: null,
};

const renderTracking = () => render(
  <MemoryRouter initialEntries={['/track/test-token']}>
    <Routes><Route path="/track/:token" element={<PublicTrackingPage />} /></Routes>
  </MemoryRouter>,
);

beforeEach(() => { mocks.fetch.mockReset(); });
afterEach(cleanup);

describe('honest transport progress', () => {
  it('keeps an estimated arrival separate from a recorded arrival', async () => {
    mocks.fetch.mockResolvedValue(response);
    renderTracking();
    expect(await screen.findByText(/Beräknad ankomst/)).toBeInTheDocument();
    expect(screen.getByText('Ankomst')).toBeInTheDocument();
    expect(screen.queryByText('Ankomst registrerad')).not.toBeInTheDocument();
  });

  it('preserves the last retrieved transport after a failed refresh and recovers on retry', async () => {
    mocks.fetch.mockResolvedValueOnce(response).mockRejectedValueOnce(new Error('Offline')).mockResolvedValue(response);
    renderTracking();
    expect(await screen.findByText('Leverans till verkstaden')).toBeInTheDocument();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Uppdatera status' })));
    expect(screen.getByText('Leverans till verkstaden')).toBeInTheDocument();
    expect(within(screen.getByRole('alert')).getByText(/Senast hämtade uppgifter visas/)).toBeInTheDocument();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Uppdatera status' })));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('clearly identifies a cancelled transport', async () => {
    mocks.fetch.mockResolvedValue({ ...response, assignment: { ...response.assignment, status: 'cancelled' } });
    renderTracking();
    expect(await screen.findByText(/Transporten är avbruten/)).toBeInTheDocument();
    expect(screen.queryByText(/är på väg$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Beräknad ankomst/)).not.toBeInTheDocument();
  });

  it.each([401, 403, 404, 410])('hides transport and driver details when a previously valid link returns HTTP %s', async status => {
    mocks.fetch.mockResolvedValueOnce({ ...response, driver: { firstName: 'Alex', phone: '+460000000' }, location: { latitude: 59.33, longitude: 18.06, updatedAt: '2026-09-08T08:30:00Z' } })
      .mockRejectedValue(Object.assign(new Error('Spårningslänken finns inte eller är avstängd'), { status }));
    renderTracking();
    expect(await screen.findByRole('link', { name: 'Ring Alex' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Visa senaste position' })).toBeInTheDocument();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Uppdatera status' })));
    expect(screen.getByRole('heading', { name: 'Spårningen är inte tillgänglig' })).toBeInTheDocument();
    expect(screen.queryByText('Leverans till verkstaden')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ring Alex' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Visa senaste position' })).not.toBeInTheDocument();
  });
});
