import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import AdminApiDocs from './AdminApiDocs';

vi.mock('@/components/AdminLayout', () => ({ AdminLayout: ({ children }: { children: ReactNode }) => children }));

it('links to supported integrations without recommending internal APIs or account credentials', () => {
  const view = render(<MemoryRouter><AdminApiDocs /></MemoryRouter>);
  expect(view.container.textContent).not.toMatch(/\/(?:rest|functions)\/v1|service-nyckel|inloggningstoken|Zapier/);
  expect(screen.getByRole('link', { name: 'Öppna anslutningar' })).toHaveAttribute('href', '/admin/settings?section=integrations');
  expect(screen.getByRole('link', { name: 'Fråga om en integration' })).toHaveAttribute('href', '/kontakt');
});
