import { useState } from 'react';
import { FileDown, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button, type ButtonProps } from '@/components/ui/button';
import { useSettings } from '@/hooks/useData';
import { getStockholmDateKey } from '@/features/dispatch/dispatch-utils';
import { loadWaitingTimes } from '@/features/waiting-time/use-waiting-times';
import type { WaitingTime } from '@/features/waiting-time/waiting-time';
import { buildTransportDocument, documentNumber, imageDataUrl, renderTransportDocuments, type TransportDocumentAssignment } from './transport-document';

type Props = Omit<ButtonProps, 'onClick'> & {
  assignments: TransportDocumentAssignment[];
  label?: string;
};

/** Downloads consignment notes (one page per assignment) for printing or sharing. */
export function TransportDocumentButton({ assignments, label, disabled, ...buttonProps }: Props) {
  const settings = useSettings();
  const [busy, setBusy] = useState(false);
  const count = assignments.length;

  const download = async () => {
    if (!count || busy) return;
    setBusy(true);
    try {
      const ids = assignments.map(assignment => assignment.id);
      let waits: WaitingTime[] = [];
      try {
        waits = await loadWaitingTimes(ids);
      } catch {
        toast.warning('Väntetiderna kunde inte hämtas och saknas i fraktsedeln.');
      }
      const signatures = await Promise.all(assignments.map(assignment => (assignment.signature_url ? imageDataUrl(assignment.signature_url) : Promise.resolve(null))));
      const documents = assignments.map((assignment, index) => buildTransportDocument(assignment, {
        company: settings.data ?? null,
        waits,
        signatureImage: signatures[index],
      }));
      const fileName = count === 1 ? `Fraktsedel-${documentNumber(assignments[0].id)}.pdf` : `Fraktsedlar-${getStockholmDateKey()}-${count}st.pdf`;
      renderTransportDocuments(documents).save(fileName);
    } catch (error) {
      console.error('[TransportDocument] render failed', error);
      toast.error('Fraktsedeln kunde inte skapas. Försök igen.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button type="button" variant="outline" size="sm" {...buttonProps} disabled={disabled || busy || !count} onClick={() => void download()}>
      {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <FileDown className="mr-1 h-4 w-4" />}
      {label ?? (count > 1 ? `Fraktsedlar (${count})` : 'Fraktsedel')}
    </Button>
  );
}
