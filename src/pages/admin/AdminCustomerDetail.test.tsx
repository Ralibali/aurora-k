import type { ReactNode } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AdminCustomerDetail from './AdminCustomerDetail';

const mocks = vi.hoisted(() => ({ savePrice: vi.fn(), loadTokens: vi.fn(), deleteToken: vi.fn(), success: vi.fn(), error: vi.fn() }));
const ready = <T,>(data: T) => ({ data, isLoading: false, isSuccess: true, isError: false, isFetching: false, refetch: vi.fn() });
vi.mock('@/components/AdminLayout', () => ({ AdminLayout: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
vi.mock('@/components/admin/AdminCustomerChat', () => ({ AdminCustomerChat: () => null }));
vi.mock('@/features/waiting-time/CustomerWaitingTerms', () => ({ CustomerWaitingTerms: () => null }));
vi.mock('@/features/container-rent/CustomerRentTerms', () => ({ CustomerRentTerms: () => null }));
vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));
vi.mock('@/hooks/useData', () => ({
  useCustomer: () => ready({ id: 'customer-1', name: 'Testkund', payment_terms_days: 30, pricing_type: 'manual' }),
  useAssignments: () => ready([]), useInvoices: () => ready([]),
  useUpdateCustomer: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock('@/hooks/useNewFeatures', () => ({
  useCustomerPriceList: () => ready([]),
  useArticles: () => ready([{ id: 'article-1', name: 'Pall' }]),
  useUpsertCustomerPrice: () => ({ mutate: mocks.savePrice, isPending: false }),
  useDeleteCustomerPrice: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => ({
  select: () => ({ eq: () => ({ order: mocks.loadTokens }) }),
  delete: () => ({ eq: mocks.deleteToken }),
}) } }));
// Select's keyboard and portal behavior is covered in browser tests; these cases exercise saving.
vi.mock('@/components/ui/select', () => ({
  Select: ({ value, onValueChange, disabled, children }: { value: string; onValueChange: (value: string) => void; disabled?: boolean; children: ReactNode }) => <select aria-label="Artikel" value={value} onChange={event => onValueChange(event.target.value)} disabled={disabled}><option value="">Välj artikel</option>{children}</select>,
  SelectTrigger: () => null, SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: ReactNode }) => <option value={value}>{children}</option>,
}));

function renderCustomer() {
  return render(<MemoryRouter initialEntries={['/admin/customers/customer-1']}><Routes><Route path="/admin/customers/:id" element={<AdminCustomerDetail />} /></Routes></MemoryRouter>);
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.loadTokens.mockResolvedValue({ data: [{ id: 'token-1', token: 'test-token', created_at: '2026-12-01T10:00:00Z', expires_at: null }], error: null });
});
afterEach(cleanup);

describe('customer detail saving and retry', () => {
  it('keeps a failed customer price for retry and clears it only after successful saving', async () => {
    renderCustomer();
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Prislistor' }), { button: 0, ctrlKey: false });
    fireEvent.change(screen.getByRole('combobox', { name: 'Artikel' }), { target: { value: 'article-1' } });
    fireEvent.change(screen.getByLabelText('Pris (kr)'), { target: { value: '250' } });
    fireEvent.click(screen.getByRole('button', { name: 'Spara kundpris' }));
    expect(mocks.savePrice).toHaveBeenLastCalledWith({ customer_id: 'customer-1', article_id: 'article-1', price: 250 }, expect.any(Object));
    await act(async () => { mocks.savePrice.mock.calls[0][1].onError(); });
    expect(screen.getByRole('alert')).toHaveTextContent('Dina uppgifter finns kvar');
    expect(screen.getByLabelText('Pris (kr)')).toHaveValue(250);
    expect(screen.getByRole('combobox', { name: 'Artikel' })).toHaveValue('article-1');
    fireEvent.click(screen.getByRole('button', { name: 'Spara kundpris' }));
    await act(async () => { mocks.savePrice.mock.calls[1][1].onSuccess(); });
    expect(screen.getByLabelText('Pris (kr)')).toHaveValue(null);
    expect(screen.getByRole('combobox', { name: 'Artikel' })).toHaveValue('');
  });

  it('does not hide a portal link or claim success when revocation fails', async () => {
    mocks.deleteToken.mockResolvedValueOnce({ error: new Error('Temporary failure') }).mockResolvedValueOnce({ error: null });
    renderCustomer();
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Portal' }), { button: 0, ctrlKey: false });
    expect(await screen.findByRole('link', { name: 'Öppna kundportal i ny flik' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ta bort portallänk' }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('Länken kunde inte tas bort. Den finns kvar, försök igen.'));
    expect(screen.getByRole('link', { name: 'Öppna kundportal i ny flik' })).toBeInTheDocument();
    expect(mocks.success).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Ta bort portallänk' }));
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Öppna kundportal i ny flik' })).not.toBeInTheDocument());
    expect(mocks.success).toHaveBeenCalledWith('Länk borttagen');
  });
});
