import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PortalInvoiceDownloadButton } from './PortalInvoiceDownloadButton';

const mocks = vi.hoisted(() => ({ generate: vi.fn(), build: vi.fn(), save: vi.fn() }));
vi.mock('@/lib/invoice-pdf', () => ({ generateInvoicePdf: mocks.generate }));
vi.mock('@/features/invoicing/invoice-document', () => ({ buildInvoicePdfData: mocks.build }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

describe('portal invoice download', () => {
  it('shows a PDF failure and retries the same invoice document without changing its amounts', () => {
    const invoice = { invoice_number: 1042, total_ex_vat: 1000, vat_amount: 250, total_inc_vat: 1250 };
    const settings = { company_name: 'Teståkeriet AB', org_number: null, address: null, zip_city: null, email: null, phone: null, bankgiro: null, plusgiro: null, vat_number: null };
    const document = { invoiceNumber: 1042, totalExVat: 1000, vatAmount: 250, totalIncVat: 1250 };
    mocks.build.mockReturnValue(document);
    mocks.generate.mockImplementationOnce(() => { throw new Error('PDF generation failed'); }).mockReturnValueOnce({ save: mocks.save });
    render(<PortalInvoiceDownloadButton invoice={invoice} assignments={[]} settings={settings} />);

    const download = screen.getByRole('button', { name: 'Ladda ner faktura 1042 som PDF' });
    fireEvent.click(download);
    expect(screen.getByRole('alert')).toHaveTextContent('PDF-filen kunde inte skapas');
    expect(mocks.save).not.toHaveBeenCalled();
    fireEvent.click(download);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(mocks.build).toHaveBeenNthCalledWith(1, invoice, [], settings);
    expect(mocks.build).toHaveBeenNthCalledWith(2, invoice, [], settings);
    expect(mocks.generate).toHaveBeenLastCalledWith(document);
    expect(mocks.save).toHaveBeenCalledExactlyOnceWith('Faktura-1042.pdf');
  });
});
