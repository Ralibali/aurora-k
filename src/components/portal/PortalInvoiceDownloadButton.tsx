import { useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { generateInvoicePdf } from '@/lib/invoice-pdf';
import { buildInvoicePdfData, type InvoiceAssignment, type InvoiceCompanySettings } from '@/features/invoicing/invoice-document';

type Props = {
  invoice: Record<string, unknown>;
  assignments: InvoiceAssignment[];
  settings: InvoiceCompanySettings | null | undefined;
};

export function PortalInvoiceDownloadButton({ invoice, assignments, settings }: Props) {
  const [error, setError] = useState('');
  const handleDownload = () => {
    if (!settings) return;
    setError('');
    try { generateInvoicePdf(buildInvoicePdfData(invoice, assignments, settings)).save(`Faktura-${invoice.invoice_number}.pdf`); }
    catch { setError('PDF-filen kunde inte skapas. Försök igen.'); }
  };

  return (
    <div className="space-y-2">
      <Button type="button" variant="outline" className="min-h-11" onClick={handleDownload} disabled={!settings} aria-label={`Ladda ner faktura ${invoice.invoice_number} som PDF`}>
        <Download className="h-4 w-4" aria-hidden="true" /> PDF
      </Button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!settings && <p className="text-xs text-muted-foreground">PDF-underlaget saknas just nu.</p>}
    </div>
  );
}
