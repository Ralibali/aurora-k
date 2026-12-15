import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { resetGoogleMapsConfig } from '@/lib/google-maps';
import AdminLiveMap from './AdminLiveMap';
import AdminRouteOptimizer from './AdminRouteOptimizer';

const mocks = vi.hoisted(() => ({
  config: vi.fn(), load: vi.fn(), map: vi.fn(), directions: vi.fn(), error: vi.fn(),
  assignments: [{
    id: 'job', assigned_driver_id: 'driver', status: 'pending', title: 'Leverans',
    scheduled_start: new Date().toISOString(), address: 'A', pickup_address: 'A', delivery_address: 'B',
  }],
}));
vi.mock('@/components/AdminLayout', () => ({ AdminLayout: ({ children }: { children: ReactNode }) => children }));
vi.mock('@/features/routes/DayOptimizerPanel', () => ({ DayOptimizerPanel: () => null }));
vi.mock('@/hooks/useDemoMode', () => ({ useDemoMode: () => ({ enabled: false }) }));
vi.mock('@/hooks/useData', () => ({
  useDrivers: () => ({ data: [{ id: 'driver', full_name: 'Testförare' }] }),
  useAssignments: () => ({ data: mocks.assignments }),
}));
vi.mock('sonner', () => ({ toast: { error: mocks.error } }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  functions: { invoke: mocks.config },
  from: () => ({ select: async () => ({ data: [] }) }),
  channel: () => ({ on: () => ({ subscribe: vi.fn() }) }),
  removeChannel: vi.fn(),
} }));
vi.mock('@googlemaps/js-api-loader', () => ({ setOptions: vi.fn(), importLibrary: mocks.load }));
vi.mock('./AdminLiveMapLeaflet', () => ({ default: () => <div>Grundkarta för förare</div> }));
vi.mock('./AdminRouteMapLeaflet', () => ({ default: () => <div>Grundkarta för rutt</div> }));

beforeEach(() => {
  vi.resetAllMocks();
  resetGoogleMapsConfig();
  mocks.config.mockResolvedValue({ data: { configured: true, key: 'fixture' } });
  mocks.load.mockResolvedValue({});
  vi.stubGlobal('google', { maps: {
    Map: class { constructor() { mocks.map(); } fitBounds = vi.fn(); },
    LatLngBounds: class { extend = vi.fn(); },
    InfoWindow: class { close = vi.fn(); },
    Polyline: class { setMap = vi.fn(); },
    event: { clearInstanceListeners: vi.fn() },
    importLibrary: async () => ({ Route: { computeRoutes: mocks.directions } }),
  } });
});

afterEach(() => {
  cleanup();
  delete window.gm_authFailure;
  vi.unstubAllGlobals();
});

async function selectRoute() {
  render(<MemoryRouter><AdminRouteOptimizer /></MemoryRouter>);
  const driver = screen.getByRole('combobox', { name: 'Förare' });
  // Radix supports typeahead selection with the menu closed.
  fireEvent.keyDown(driver, { key: 'T' });
  expect(await screen.findByText('Grundkarta för rutt')).toBeVisible();
}

describe('explicit choice of Google Maps', () => {
  it('keeps the live map on OpenStreetMap until chosen and falls back on a late Google rejection', async () => {
    render(<MemoryRouter><AdminLiveMap /></MemoryRouter>);
    expect(await screen.findByText('Grundkarta för förare')).toBeVisible();
    const choose = await screen.findByRole('button', { name: 'Visa Google Maps' });
    expect(mocks.load).not.toHaveBeenCalled();
    fireEvent.click(choose);
    await waitFor(() => expect(mocks.map).toHaveBeenCalledOnce());
    act(() => window.gm_authFailure?.());
    expect(await screen.findByText('Grundkarta för förare')).toBeVisible();
    expect(screen.getByText(/Google Maps kunde inte laddas/)).toBeVisible();
  });

  it('loads the Google route only on request and keeps its driving estimates off the base map', async () => {
    mocks.directions.mockResolvedValue({ routes: [{ path: [{ lat: 58, lng: 15 }], distanceMeters: 12000, durationMillis: 600000 }] });
    await selectRoute();
    expect(mocks.load).not.toHaveBeenCalled();
    expect(mocks.directions).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Beräkna körväg i Google Maps' }));
    expect(await screen.findByText(/12 km · cirka 10 min/)).toBeVisible();
    await waitFor(() => expect(mocks.map).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByRole('button', { name: 'Visa grundkarta' }));
    expect(await screen.findByText('Grundkarta för rutt')).toBeVisible();
    expect(screen.queryByText(/12 km/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Visa Google Maps' }));
    expect(await screen.findByText(/12 km · cirka 10 min/)).toBeVisible();
    expect(mocks.directions).toHaveBeenCalledOnce();
  });

  it('restores the route map when the Google script fails after an explicit selection', async () => {
    await selectRoute();
    mocks.load.mockRejectedValueOnce(new Error('offline'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      fireEvent.click(screen.getByRole('button', { name: 'Visa Google Maps' }));
      expect(await screen.findByText(/Google Maps kunde inte laddas/)).toBeVisible();
      expect(screen.getByText('Grundkarta för rutt')).toBeVisible();
      expect(mocks.directions).not.toHaveBeenCalled();
    } finally { log.mockRestore(); }
  });

  it('retains the stop list and navigation links if Google refuses to calculate', async () => {
    mocks.directions.mockRejectedValue(new Error('ApiTargetBlockedMapError'));
    await selectRoute();
    fireEvent.click(screen.getByRole('button', { name: 'Beräkna körväg i Google Maps' }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith(expect.stringMatching(/Grundkartan/)));
    expect(screen.getByText('Grundkarta för rutt')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Öppna körväg i Google Maps' })).toHaveAttribute('href', expect.stringContaining('destination=B'));
  });

  it('offers the base map and navigation without Google credentials', async () => {
    mocks.config.mockResolvedValue({ data: { configured: false } });
    await selectRoute();
    expect(screen.queryByRole('button', { name: /Google Maps/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Öppna körväg i Google Maps' })).toBeVisible();
    expect(mocks.load).not.toHaveBeenCalled();
  });
});
