import { SwedishDateInput } from '@/components/ui/swedish-date-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export type FirstAssignmentDraft = {
  customerName: string;
  title: string;
  scheduledStart: string;
  pickupAddress: string;
  deliveryAddress: string;
  driverId: string;
};

export function FirstAssignmentStep({ draft, drivers, submitting, onChange, onSubmit, onSkip, onRefreshDrivers }: {
  draft: FirstAssignmentDraft;
  drivers: Array<{ id: string; full_name: string }>;
  submitting: boolean;
  onChange: (field: keyof FirstAssignmentDraft, value: string) => void;
  onSubmit: () => void;
  onSkip: () => void;
  onRefreshDrivers: () => void;
}) {
  const ready = Boolean(draft.customerName.trim() && draft.title.trim() && draft.scheduledStart && draft.driverId);

  return (
    <div className="space-y-5">
      <div><h2 className="text-lg font-semibold">Skapa första uppdraget</h2><p className="mt-1 text-sm text-muted-foreground">Välj kund, tid och chaufför. Du kan också skapa uppdraget senare.</p></div>
      <div className="space-y-2"><Label htmlFor="first-assignment-customer">Kund</Label><Input className="auth-input" id="first-assignment-customer" value={draft.customerName} onChange={event => onChange('customerName', event.target.value)} placeholder="Kund AB" /></div>
      <div className="space-y-2"><Label htmlFor="first-assignment-title">Uppdrag</Label><Input className="auth-input" id="first-assignment-title" value={draft.title} onChange={event => onChange('title', event.target.value)} placeholder="Leverans till kund" /></div>
      <div className="space-y-2"><Label htmlFor="first-assignment-start">Planerad start</Label><SwedishDateInput className="auth-input" id="first-assignment-start" type="datetime-local" value={draft.scheduledStart} onValueChange={value => onChange('scheduledStart', value)} /></div>
      <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="first-assignment-pickup">Hämtadress</Label><Input className="auth-input" id="first-assignment-pickup" value={draft.pickupAddress} onChange={event => onChange('pickupAddress', event.target.value)} /></div><div className="space-y-2"><Label htmlFor="first-assignment-delivery">Leveransadress</Label><Input className="auth-input" id="first-assignment-delivery" value={draft.deliveryAddress} onChange={event => onChange('deliveryAddress', event.target.value)} /></div></div>
      <div className="space-y-2"><Label htmlFor="first-assignment-driver">Chaufför</Label><Select value={draft.driverId} onValueChange={value => onChange('driverId', value)}><SelectTrigger id="first-assignment-driver"><SelectValue placeholder={drivers.length ? 'Välj chaufför' : 'Inga chaufförer registrerade'} /></SelectTrigger><SelectContent>{drivers.map(driver => <SelectItem key={driver.id} value={driver.id}>{driver.full_name}</SelectItem>)}</SelectContent></Select>{drivers.length === 0 && <p className="text-xs text-amber-700">Slutför utan uppdrag och skapa det när en chaufför har accepterat sin inbjudan.</p>}</div>
      <Button type="button" size="sm" variant="outline" onClick={onRefreshDrivers} disabled={submitting}>Uppdatera chaufförer</Button>
      <div className="space-y-2"><Button className="auth-submit" disabled={submitting || !ready} onClick={onSubmit}>{submitting ? 'Skapar…' : 'Skapa uppdrag och slutför'}</Button><Button type="button" variant="ghost" className="w-full" disabled={submitting} onClick={onSkip}>Slutför utan uppdrag</Button></div>
    </div>
  );
}
