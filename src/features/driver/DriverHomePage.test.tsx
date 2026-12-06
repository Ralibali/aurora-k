import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import DriverHomePage from './DriverHomePage';

const fixtures = vi.hoisted(() => ({
  assignments: [
    { id: 'later-job', title: 'Kommande leverans', status: 'pending', scheduled_start: '2099-12-01T10:00:00Z' },
    { id: 'active-job', title: 'Påbörjad leverans', status: 'active', actual_start: '2099-12-02T09:00:00Z', scheduled_start: '2099-12-02T09:00:00Z' },
  ],
}));

vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'driver' } }) }));
vi.mock('@/hooks/useData', () => ({
  useProfile: () => ({ data: { full_name: 'Kim Förare' } }),
  useDriverAssignments: () => ({ data: fixtures.assignments, isLoading: false, isError: false, refetch: vi.fn() }),
  useSettings: () => ({ data: { phone: '070 123 45 67' } }),
}));
vi.mock('@/hooks/useDriverSettings', () => ({ useEffectiveDriverSettings: () => ({ data: { show_time_report: false } }) }));

afterEach(cleanup);

describe('driver next action', () => {
  it('keeps the active assignment as the next action and respects hidden time reporting', () => {
    render(<MemoryRouter><DriverHomePage /></MemoryRouter>);
    expect(screen.getByText('Fortsätt körning').closest('a')).toHaveAttribute('href', '/driver/assignments/active-job');
    expect(screen.queryByRole('link', { name: 'Tidrapport' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Kontakta kontoret' })).toHaveAttribute('href', 'tel:0701234567');
  });
});
