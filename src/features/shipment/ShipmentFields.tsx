import { useEffect, useId, useState } from 'react';
import { AlertTriangle, Package } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { SHIPMENT_LIMITS, parseShipmentForm, suggestedRouteDemand, type ShipmentForm } from './shipment';

type Props = {
  value: ShipmentForm;
  onChange: (next: ShipmentForm) => void;
  /** Capacity units for route optimisation. Omit to hide the field. */
  routeDemand?: string;
  onRouteDemandChange?: (next: string) => void;
  defaultOpen?: boolean;
  /** Render without the collapsible wrapper, e.g. inside an editor that already collapses. */
  collapsible?: boolean;
};

type QuantityKey = 'packageCount' | 'palletPlaces' | 'weightKg' | 'volumeM3' | 'loadingMeters';
const quantityFields: { key: QuantityKey; label: string; placeholder: string }[] = [
  { key: 'packageCount', label: 'Kolli', placeholder: 'st' },
  { key: 'palletPlaces', label: 'Pallplatser', placeholder: 't.ex. 2' },
  { key: 'weightKg', label: 'Vikt, kg', placeholder: 'kg' },
  { key: 'volumeM3', label: 'Volym, m³', placeholder: 'm³' },
  { key: 'loadingMeters', label: 'Flakmeter', placeholder: 'm' },
];

export function ShipmentFields({ value, onChange, routeDemand, onRouteDemandChange, defaultOpen, collapsible = true }: Props) {
  const id = useId();
  const set = <K extends keyof ShipmentForm>(key: K, next: ShipmentForm[K]) => onChange({ ...value, [key]: next });
  const parsed = parseShipmentForm(value);
  const suggestion = parsed.value ? suggestedRouteDemand(parsed.value) : null;
  const filled = Object.entries(value).some(([key, field]) => key === 'dangerousGoods' ? field === true : String(field).trim() !== '');
  // Opens when content appears (copy, import, smart text) but never collapses under the user's cursor.
  const [open, setOpen] = useState(Boolean(defaultOpen || filled));
  useEffect(() => { if (filled) setOpen(true); }, [filled]);

  const fields = (
    <div className={collapsible ? 'mt-4 space-y-4' : 'space-y-4'}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${id}-reference`}>Kundens referens</Label>
          <Input id={`${id}-reference`} value={value.customerReference} maxLength={SHIPMENT_LIMITS.customerReference} onChange={event => set('customerReference', event.target.value)} placeholder="PO-, order- eller bokningsnummer" />
          <p className="text-xs text-muted-foreground">Skrivs ut på fraktsedel och fakturarad.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${id}-goods`}>Godsbeskrivning</Label>
          <Input id={`${id}-goods`} value={value.goodsDescription} maxLength={SHIPMENT_LIMITS.goodsDescription} onChange={event => set('goodsDescription', event.target.value)} placeholder="T.ex. byggskivor, möbler, fat" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {quantityFields.map(field => (
          <div key={field.key} className="space-y-2">
            <Label htmlFor={`${id}-${field.key}`}>{field.label}</Label>
            <Input
              id={`${id}-${field.key}`}
              inputMode="decimal"
              value={value[field.key]}
              onChange={event => set(field.key, event.target.value)}
              placeholder={field.placeholder}
            />
          </div>
        ))}
      </div>

      {onRouteDemandChange && (
        <div className="space-y-2 sm:max-w-xs">
          <Label htmlFor={`${id}-demand`}>Lastbehov för ruttplanering</Label>
          <Input id={`${id}-demand`} inputMode="numeric" value={routeDemand ?? ''} onChange={event => onRouteDemandChange(event.target.value)} placeholder={suggestion ? `Förslag: ${suggestion}` : '1'} />
          <p className="text-xs text-muted-foreground">
            Samma enhet som fordonens kapacitet, till exempel pallplatser.
            {suggestion && !routeDemand?.trim() ? ` Lämnas fältet tomt används ${suggestion} från pallplatserna.` : ''}
          </p>
        </div>
      )}

      <div className={`rounded-lg border p-3 ${value.dangerousGoods ? 'border-amber-300 bg-amber-50' : ''}`}>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor={`${id}-adr`} className="flex cursor-pointer items-center gap-2">
            <AlertTriangle className={`h-4 w-4 ${value.dangerousGoods ? 'text-amber-700' : 'text-muted-foreground'}`} /> Farligt gods (ADR)
          </Label>
          <Switch id={`${id}-adr`} checked={value.dangerousGoods} onCheckedChange={checked => set('dangerousGoods', checked)} />
        </div>
        {value.dangerousGoods && (
          <div className="mt-3 space-y-2">
            <Label htmlFor={`${id}-adr-note`}>Uppgifter från avsändarens transporthandling</Label>
            <Textarea id={`${id}-adr-note`} rows={2} maxLength={SHIPMENT_LIMITS.dangerousGoodsNote} value={value.dangerousGoodsNote} onChange={event => set('dangerousGoodsNote', event.target.value)} placeholder="UN-nummer, officiell benämning, klass, förpackningsgrupp och mängd" />
            <p className="text-xs text-amber-900">Visas för föraren och på fraktsedeln. Kontrollera alltid mot avsändarens egna ADR-handlingar.</p>
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${id}-pickup-contact`}>Kontakt vid hämtning</Label>
          <Input id={`${id}-pickup-contact`} value={value.pickupContact} maxLength={SHIPMENT_LIMITS.contact} onChange={event => set('pickupContact', event.target.value)} placeholder="Namn och telefon" />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${id}-delivery-contact`}>Kontakt vid leverans</Label>
          <Input id={`${id}-delivery-contact`} value={value.deliveryContact} maxLength={SHIPMENT_LIMITS.contact} onChange={event => set('deliveryContact', event.target.value)} placeholder="Namn och telefon" />
        </div>
      </div>
    </div>
  );

  if (!collapsible) return fields;

  return (
    <details className="rounded-lg border p-4" open={open} onToggle={event => setOpen(event.currentTarget.open)}>
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
        <Package className="h-4 w-4" /> Gods, referens och kontakter
        {filled && <span className="ml-auto text-xs font-normal text-muted-foreground">Ifyllt</span>}
      </summary>
      {fields}
    </details>
  );
}
