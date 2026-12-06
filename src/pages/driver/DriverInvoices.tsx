import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { InvoiceStatusBadge } from '@/components/InvoiceStatusBadge';
import { useInvoices, useAssignments, useSettings } from '@/hooks/useData';
import { generateInvoicePdf } from '@/lib/invoice-pdf';
import { calculateDecimalHours } from '@/lib/format';
import { FileText, Download } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

export default function DriverInvoices() {
  const { data: invoices, isLoading, isError, refetch } = useInvoices();
  const { data: allAssignments } = useAssignments();
  const { data: settings } = useSettings();
  const [downloadError, setDownloadError] = useState('');

  const now = new Date().toISOString().split('T')[0];
  const processed = (invoices ?? []).map(i => ({
    ...i,
    status: i.status === 'sent' && i.due_date < now ? 'overdue' : i.status,
  }));

  const handleDownload = (inv: typeof processed[0]) => {
    setDownloadError('');
    const customer = inv.customer;
    if (!customer || !settings) {
      setDownloadError('Fakturauppgifterna är inte tillgängliga ännu. Försök igen om en stund.');
      return;
    }

    try {
    const invoiceAssignments = (allAssignments ?? []).filter(a =>
      inv.assignment_ids.includes(a.id)
    );

    const lines = invoiceAssignments.map(a => {
      const hours = a.actual_start && a.actual_stop ? calculateDecimalHours(a.actual_start, a.actual_stop) : 0;
      const unitPrice = customer.pricing_type === 'per_delivery' ? (customer.price_per_delivery || 0) : (customer.price_per_hour || 0);
      const amount = customer.pricing_type === 'per_delivery' ? unitPrice : hours * unitPrice;
      return { date: a.actual_start, description: a.title, driver: a.driver?.full_name || '', hours, unitPrice, amount };
    });

    const vatRate = inv.total_ex_vat > 0 ? Math.round((inv.vat_amount / inv.total_ex_vat) * 100) : 0;

    const doc = generateInvoicePdf({
      invoiceNumber: inv.invoice_number,
      invoiceDate: inv.invoice_date,
      dueDate: inv.due_date,
      reference: inv.reference,
      message: inv.message,
      customer: { name: customer.name, org_number: customer.org_number, invoice_address: customer.invoice_address },
      company: {
        company_name: settings.company_name, org_number: settings.org_number,
        address: settings.address, zip_city: settings.zip_city,
        email: settings.email, phone: settings.phone,
        bankgiro: settings.bankgiro, plusgiro: settings.plusgiro, vat_number: settings.vat_number,
      },
      lines,
      totalExVat: inv.total_ex_vat,
      vatAmount: inv.vat_amount,
      totalIncVat: inv.total_inc_vat,
      vatRate,
    });

    doc.save(`Faktura-${inv.invoice_number}.pdf`);
    toast.success('PDF nedladdad');
    } catch { setDownloadError('Fakturan kunde inte hämtas som PDF. Försök igen.'); }
  };

  return (
      <div className="driver-page space-y-5">
        <header className="driver-page-heading"><h1>Mina fakturor</h1><p>Fakturor kopplade till dina uppdrag och PDF-underlag.</p></header>

        {isLoading && <div role="status" className="space-y-3"><span className="sr-only">Hämtar fakturorna…</span>{[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}</div>}
        {isError && <div role="alert" className="driver-form-error"><p>Fakturorna kunde inte hämtas.</p><Button variant="outline" className="mt-3" onClick={() => void refetch()}>Försök igen</Button></div>}
        {downloadError && <p role="alert" className="driver-form-error">{downloadError}</p>}

        {!isLoading && !isError && processed.length === 0 && (
          <div className="driver-empty">
            <FileText aria-hidden="true" />
            <p className="font-medium">Inga fakturor ännu</p>
            <p className="mt-1">Fakturor kopplade till dina uppdrag visas här.</p>
          </div>
        )}

        {processed.map(inv => (
            <Card key={inv.id}>
              <CardContent className="py-5 px-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h2 className="text-base font-medium">Faktura #{inv.invoice_number}</h2>
                  <InvoiceStatusBadge status={inv.status} />
                </div>
                <p className="break-words text-sm text-muted-foreground">{inv.customer?.name}</p>
                <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t pt-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Förfaller: {inv.due_date}</p>
                    <p className="mt-2 text-2xl font-medium tabular-nums">{inv.total_inc_vat.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} kr</p>
                  </div>
                  <Button variant="outline" onClick={() => handleDownload(inv)} aria-label={`Ladda ner faktura ${inv.invoice_number} som PDF`}>
                    <Download className="h-4 w-4" aria-hidden="true" /> PDF
                  </Button>
                </div>
              </CardContent>
            </Card>
        ))}
      </div>
  );
}
