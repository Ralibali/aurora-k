import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

const failure = new Error('Failed to fetch dynamically imported module: https://example.test/driver-detail.js');
function UnavailablePage(): never {
  throw failure;
}

it('explains unavailable page downloads without displaying internal module URLs', () => {
  const logger = vi.spyOn(console, 'error').mockImplementation(() => {});
  const silenceExpectedFailure = (event: ErrorEvent) => { if (event.error === failure) event.preventDefault(); };
  window.addEventListener('error', silenceExpectedFailure);
  try {
    render(<ErrorBoundary><UnavailablePage /></ErrorBoundary>);
    expect(screen.getByRole('alert')).toHaveTextContent('Kontrollera internetanslutningen');
    expect(screen.getByRole('alert')).not.toHaveTextContent('example.test');
    expect(screen.getByRole('button', { name: 'Ladda om sidan' })).toBeVisible();
  } finally {
    window.removeEventListener('error', silenceExpectedFailure);
    logger.mockRestore();
  }
});
