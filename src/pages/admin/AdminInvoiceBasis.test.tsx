import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AdminInvoiceBasis from './AdminInvoiceBasis';

const db = vi.hoisted(() => ({ select: vi.fn(), order: vi.fn() }));
vi.mock('@/components/AdminLayout', () => ({ AdminLayout: ({ children }: { children: ReactNode }) => children }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ companyId: 'company', user: { id: 'admin' } }) }));
vi.mock('@/hooks/useData', () => ({
  useCustomers: () => ({ data: [] }),
  useAssignments: () => ({ data: [{
    id: 'job', company_id: 'company', customer_id: 'customer', title: 'Leverans City',
    status: 'completed', invoiced: false, cost: 1625, customer: { id: 'customer', name: 'Kunden' },
    actual_start: '2020-01-02T09:00:00Z', actual_stop: '2020-01-02T10:00:00Z',
  }] }),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => ({ select: db.select }) } }));
vi.mock('@/features/invoicing/invoice-basis', async importOriginal => ({
  ...await importOriginal<typeof import('@/features/invoicing/invoice-basis')>(),
  useInvoiceExtras: () => ({ data: new Map([['job', { articles: [], waits: [] }]]) }),
}));

function openBasis(data: unknown, count?: number) {
  db.select.mockReturnValue({ eq: () => ({ order: db.order }) });
  db.order.mockResolvedValue({ data, count, error: null });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter><AdminInvoiceBasis /></MemoryRouter></QueryClientProvider>);
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Invoice basis coverage and scope', () => {
  it('explains per-job rounding, combined invoices and the loaded selection', async () => {
    openBasis([], 0);
    const summary = await screen.findByRole('region', { name: 'Ofakturerat i minst sju dygn' });
    expect(await within(summary).findByText('1 625 kr')).toBeInTheDocument();
    expect(summary).toHaveTextContent('Varje uppdrag avrundas för sig.');
    expect(summary).toHaveTextContent('Vid samlingsfakturering kan det skilja några ören.');
    expect(screen.getByText(/inlästa uppdrag/)).toBeInTheDocument();
    expect(screen.getByText(/Gruppens belopp/)).toHaveTextContent('exkl. moms');
    expect(db.select).toHaveBeenCalledWith('*', { count: 'exact' });
  });

  it.each([
    { data: null, count: 0 }, { data: [], count: 1 }, { data: [], count: undefined },
  ])('hides totals and invoice actions if deviation coverage is uncertain ($count)', async ({ data, count }) => {
    openBasis(data, count);
    expect(await screen.findByRole('alert')).toHaveTextContent('Avvikelserna kunde inte kontrolleras');
    expect(screen.queryByText('1 625 kr')).not.toBeInTheDocument();
    expect(screen.queryByText('Att fakturera')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Skapa faktura' })).not.toBeInTheDocument();
  });
});
