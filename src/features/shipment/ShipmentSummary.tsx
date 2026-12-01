import type { ReactNode } from 'react';
import { AlertTriangle, Package, Phone } from 'lucide-react';
import { cn } from '@/lib/utils';
import { contactPhone, hasShipmentDetails, shipmentQuantityParts, type ShipmentDetails } from './shipment';

function Item({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('min-w-0', className)}>
      <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-foreground">{children}</dd>
    </div>
  );
}

function Contact({ contact, callable }: { contact: string; callable: boolean }) {
  const phone = contactPhone(contact);
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span>{contact}</span>
      {callable && phone && (
        <a href={`tel:${phone}`} className="inline-flex min-h-9 items-center gap-1 rounded-full border px-3 text-xs font-semibold text-primary active:scale-95">
          <Phone className="h-3.5 w-3.5" /> Ring
        </a>
      )}
    </span>
  );
}

/** Shipment, reference and contacts for an assignment. Renders nothing for legacy assignments. */
export function ShipmentSummary({ details, variant = 'admin', className }: { details: ShipmentDetails; variant?: 'admin' | 'driver'; className?: string }) {
  if (!hasShipmentDetails(details)) return null;
  const quantities = shipmentQuantityParts(details);
  const callable = variant === 'driver';
  return (
    <section aria-label="Gods och referens" className={cn('space-y-3', className)}>
      {details.dangerous_goods && (
        <div role="note" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-950">
          <p className="flex items-center gap-2 text-sm font-semibold"><AlertTriangle className="h-4 w-4" /> Farligt gods</p>
          {details.dangerous_goods_note && <p className="mt-1 whitespace-pre-wrap text-sm">{details.dangerous_goods_note}</p>}
        </div>
      )}
      <dl className={cn('grid gap-x-4 gap-y-3', variant === 'admin' && 'sm:grid-cols-2')}>
        {details.customer_reference && <Item label="Kundens referens"><span className="font-mono">{details.customer_reference}</span></Item>}
        {details.goods_description && <Item label="Gods">{details.goods_description}</Item>}
        {quantities.length > 0 && <Item label="Mängd"><span className="tabular-nums">{quantities.join(' · ')}</span></Item>}
        {details.pickup_contact && <Item label="Kontakt vid hämtning"><Contact contact={details.pickup_contact} callable={callable} /></Item>}
        {details.delivery_contact && <Item label="Kontakt vid leverans"><Contact contact={details.delivery_contact} callable={callable} /></Item>}
      </dl>
    </section>
  );
}

/** One-line variant for lists and cards. */
export function ShipmentInline({ details, className }: { details: ShipmentDetails; className?: string }) {
  const quantities = shipmentQuantityParts(details);
  if (!quantities.length && !details.dangerous_goods && !details.customer_reference) return null;
  return (
    <p className={cn('flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground', className)}>
      {quantities.length > 0 && <span className="inline-flex items-center gap-1"><Package className="h-3.5 w-3.5" />{quantities.join(' · ')}</span>}
      {details.customer_reference && <span className="font-mono">Ref {details.customer_reference}</span>}
      {details.dangerous_goods && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900"><AlertTriangle className="h-3 w-3" />Farligt gods</span>}
    </p>
  );
}
