import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import GoogleAddressSearch from '@/components/GoogleAddressSearch';
import { useState } from 'react';
import { useEffectiveDriverSettings } from '@/hooks/useDriverSettings';
import { useNavigate, useLocation } from 'react-router-dom';
import { AdminLayout } from '@/components/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useCustomers, useDrivers, useCreateAssignments } from '@/hooks/useData';
import type { Tables, TablesInsert } from '@/integrations/supabase/types';
import { useVehicles, useOrders } from '@/hooks/useNewFeatures';
import { useUpdateBookingRequest } from '@/hooks/useAllFeatures';
import { priorityLabels } from '@/lib/types';
import { sendDriverAssignmentPush } from '@/lib/driver-notifications';
import { MapPin, PackageCheck, Sparkles } from 'lucide-react';
import { AssignmentServiceFields } from '@/components/AssignmentServiceFields';
import { assignmentServiceTypes, emptyServiceDetails, buildServiceInstructions, validateServiceDetails, assignmentErrorMessage, serviceCategory } from '@/lib/assignment-services';
import { ShipmentFields } from '@/features/shipment/ShipmentFields';
import { extractShipmentFromText, mergeShipmentSuggestions, parseRouteDemand, parseShipmentForm, shipmentFormFromRow, shipmentInsertColumns, suggestedRouteDemand, type ShipmentForm } from '@/features/shipment/shipment';
import { toast } from 'sonner';

type RecurrenceFrequency = 'weekly' | 'biweekly' | 'monthly';

const serviceTypes = assignmentServiceTypes;
const MAX_RECURRING_ASSIGNMENTS = 200;

function addInterval(date: Date, freq: RecurrenceFrequency): Date {
  const d = new Date(date);
  if (freq === 'weekly') d.setDate(d.getDate() + 7);
  if (freq === 'biweekly') d.setDate(d.getDate() + 14);
  if (freq === 'monthly') d.setMonth(d.getMonth() + 1);
  return d;
}

function buildAddress(pickup: string, delivery: string) {
  if (pickup && delivery) return `${pickup} → ${delivery}`;
  return pickup || delivery;
}

function toDateTimeLocal(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function validDate(year: number, month: number, day: number) {
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

function inferDate(text: string): Date | null {
  const lower = text.toLowerCase();
  const now = new Date();

  const isoMatch = lower.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) return validDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));

  const shortDate = lower.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/);
  if (shortDate) {
    const year = shortDate[3] ? Number(shortDate[3].length === 2 ? `20${shortDate[3]}` : shortDate[3]) : now.getFullYear();
    return validDate(year, Number(shortDate[2]), Number(shortDate[1]));
  }

  const date = new Date(now);
  if (lower.includes('övermorgon')) {
    date.setDate(date.getDate() + 2);
    return date;
  }
  if (lower.includes('imorgon') || lower.includes('i morgon')) {
    date.setDate(date.getDate() + 1);
    return date;
  }
  if (lower.includes('idag') || lower.includes('i dag')) return date;

  const weekdays: Record<string, number> = { söndag: 0, måndag: 1, tisdag: 2, onsdag: 3, torsdag: 4, fredag: 5, lördag: 6 };
  const dayName = Object.keys(weekdays).find(day => new RegExp(`\\b${day}\\b`, 'i').test(lower));
  if (!dayName) return null;

  const target = weekdays[dayName];
  const diff = (target - date.getDay() + 7) % 7 || 7;
  date.setDate(date.getDate() + diff);
  return date;
}

function inferScheduledStart(text: string) {
  const date = inferDate(text);
  if (!date) return '';

  const time = text.toLowerCase().match(/kl\.?\s*(\d{1,2})(?:[:.](\d{2}))?/) || text.match(/\b(\d{1,2})[:.](\d{2})\b/);
  const hour = time ? Number(time[1]) : 8;
  const minute = time?.[2] ? Number(time[2]) : 0;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return '';

  date.setHours(hour, minute, 0, 0);
  return toDateTimeLocal(date);
}

function cleanExtract(value?: string) {
  return (value || '')
    .replace(/\b(imorgon|i morgon|övermorgon|idag|i dag|kl\.?\s*\d{1,2}(?::|\.)?\d{0,2})\b/gi, '')
    .replace(/\b(?:och\s+)?(?:kör|leverera|lämna)(?:s)?\s*$/i, '')
    .replace(/\s+/g, ' ')
    .replace(/[,.]$/g, '')
    .trim();
}

function parseSmartAssignment(text: string) {
  const normalized = text.replace(/\n+/g, ' ').trim();
  const lower = normalized.toLowerCase();
  const serviceType = serviceTypes.find(type => lower.includes(type.toLowerCase())) || '';

  const pickupLocation = normalized.match(/\bhos\s+(.+?)(?=\s+(?:imorgon|i morgon|övermorgon|idag|i dag|kl\.?|och\s+(?:kör|leverera|lämna)\b)|[.!?]|$)/i)?.[1];
  const deliveryLocation = normalized.match(/\b(?:kör|leverera|lämna)(?:s)?\s+till\s+(.+?)(?=\s+(?:imorgon|i morgon|övermorgon|idag|i dag|kl\.?|ring\b|kontakt\b)|[.!?]|$)/i)?.[1];
  const routeMatch = normalized.match(/(?:från|hämta(?:s)?\s+(?:hos|på))\s+(.+?)\s+(?:och\s+)?(?:till|->|→|kör(?:s)?\s+till|leverera(?:s)?\s+till|lämna(?:s)?\s+till)\s+(.+?)(?:[.!?]|$)/i);

  const pickup = cleanExtract(pickupLocation || routeMatch?.[1]);
  const delivery = cleanExtract(deliveryLocation || routeMatch?.[2]);
  const titleBase = serviceType || normalized.split(/[.!?]/)[0]?.slice(0, 70) || 'Transportuppdrag';

  return {
    title: pickup && delivery ? `${serviceType || 'Transport'}: ${pickup} → ${delivery}` : titleBase,
    serviceType,
    pickup,
    delivery,
    scheduledStart: inferScheduledStart(normalized),
    instructions: normalized,
  };
}

export default function AdminNewAssignment() {
  const navigate = useNavigate();
  const location = useLocation();
  type AssignmentRow = Tables<'assignments'>;
  const state = (location.state as { copy?: AssignmentRow; bookingRequestId?: string; source?: string; importedScheduledStart?: string } | null) || {};
  const copyFrom = state.copy;
  const bookingRequestId = state.bookingRequestId as string | undefined;
  const importedOrder = state.source === 'smart-order-import';

  const { data: customers } = useCustomers();
  const { data: drivers } = useDrivers();
  const { data: vehicles } = useVehicles();
  const { data: orders } = useOrders();
  const createAssignments = useCreateAssignments();
  const updateBookingRequest = useUpdateBookingRequest();

  const [title, setTitle] = useState(copyFrom?.title || '');
  const [customerId, setCustomerId] = useState(copyFrom?.customer_id || '');
  const [serviceType, setServiceType] = useState(copyFrom?.service_type || '');
  const [serviceDetails, setServiceDetails] = useState({ ...emptyServiceDetails });
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pickupAddress, setPickupAddress] = useState(copyFrom?.pickup_address || copyFrom?.address || '');
  const [deliveryAddress, setDeliveryAddress] = useState(copyFrom?.delivery_address || '');
  const [instructions, setInstructions] = useState(copyFrom?.instructions || '');
  const [priority, setPriority] = useState(copyFrom?.priority || 'normal');
  const [scheduledStart, setScheduledStart] = useState(copyFrom?.scheduled_start ? toDateTimeLocal(new Date(copyFrom.scheduled_start)) : state.importedScheduledStart || '');
  const [scheduledEnd, setScheduledEnd] = useState(copyFrom?.scheduled_end ? toDateTimeLocal(new Date(copyFrom.scheduled_end)) : '');
  const [driverId, setDriverId] = useState(copyFrom?.assigned_driver_id || '');
  const [adminComment, setAdminComment] = useState(copyFrom?.admin_comment || '');
  const [signatureOverride, setRequireSignature] = useState<boolean | null>(copyFrom?.require_signature ?? null);
  const [photoOverride, setRequirePhoto] = useState<boolean | null>(copyFrom?.require_photo ?? null);
  const driverDefaults = useEffectiveDriverSettings(driverId || undefined);
  const requireSignature = signatureOverride ?? driverDefaults.data?.require_signature ?? true;
  const requirePhoto = photoOverride ?? driverDefaults.data?.require_photo ?? true;
  const defaultsNeeded = signatureOverride === null || photoOverride === null;
  const [trackingEnabled, setTrackingEnabled] = useState(copyFrom?.tracking_enabled ?? true);
  const [cost, setCost] = useState<string>(copyFrom?.cost != null ? String(copyFrom.cost) : '');
  const [vehicleId, setVehicleId] = useState(copyFrom?.vehicle_id || '');
  const [orderId, setOrderId] = useState(copyFrom?.order_id || '');
  const [recurrenceEnabled, setRecurrenceEnabled] = useState(false);
  const [recurrenceFrequency, setRecurrenceFrequency] = useState<RecurrenceFrequency>('weekly');
  const [recurrenceEndDate, setRecurrenceEndDate] = useState('');
  const [smartInput, setSmartInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Imported orders arrive as an unsaved copy without id: suggest quantities and
  // references from the order text. A copied assignment keeps its stored values.
  const [shipment, setShipment] = useState<ShipmentForm>(() => {
    const stored = shipmentFormFromRow(copyFrom);
    const isImport = Boolean(copyFrom && !copyFrom.id && copyFrom.instructions);
    return isImport ? mergeShipmentSuggestions(stored, extractShipmentFromText(copyFrom?.instructions ?? '')).form : stored;
  });
  const [routeDemand, setRouteDemand] = useState(copyFrom?.route_demand && copyFrom.route_demand > 1 ? String(copyFrom.route_demand) : '');

  const applySmartInput = () => {
    if (!smartInput.trim()) {
      toast.error('Klistra in ett mejl, sms eller en ordertext först.');
      return;
    }
    const parsed = parseSmartAssignment(smartInput);
    const shipmentSuggestions = mergeShipmentSuggestions(shipment, extractShipmentFromText(smartInput));
    setShipment(shipmentSuggestions.form);
    setTitle(parsed.title);
    if (parsed.serviceType) setServiceType(parsed.serviceType);
    if (parsed.pickup) setPickupAddress(parsed.pickup);
    if (parsed.delivery) setDeliveryAddress(parsed.delivery);
    if (parsed.scheduledStart) setScheduledStart(parsed.scheduledStart);
    setInstructions(parsed.instructions);
    const goodsNote = shipmentSuggestions.changed ? ' Godsuppgifter fylldes också i.' : '';
    toast.success(parsed.scheduledStart
      ? `Texten tolkades och fyllde i uppdraget.${goodsNote} Kontrollera detaljerna innan du sparar.`
      : `Texten tolkades.${goodsNote} Datum och tid lämnades oförändrade eftersom inget säkert datum hittades.`);
  };

  const notifyDriver = (assignment: { id: string }, scheduledStartIso: string) => {
    const driver = (drivers ?? []).find(d => d.id === driverId);
    if (!driver) return;

    const formattedDate = new Date(scheduledStartIso).toLocaleString('sv-SE', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    sendDriverAssignmentPush(driver.id, 'Nytt uppdrag', `${title} · ${formattedDate}`, assignment.id);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setSubmitError(null);
    if (!title.trim() || !pickupAddress.trim() || !customerId || !driverId) {
      setSubmitError('Fyll i titel, adress och välj både kund och förare.');
      return;
    }
    if (cost && (!Number.isFinite(Number(cost)) || Number(cost) < 0)) {
      setSubmitError('Ange ett giltigt fakturabelopp, minst 0 kr.');
      return;
    }
    const shipmentResult = parseShipmentForm(shipment);
    if (shipmentResult.error !== null) {
      setSubmitError(shipmentResult.error);
      return;
    }
    const demand = parseRouteDemand(routeDemand);
    if (demand.error) {
      setSubmitError(demand.error);
      return;
    }
    const routeDemandValue = demand.value ?? suggestedRouteDemand(shipmentResult.value);
    const shipmentColumns = shipmentInsertColumns(shipmentResult.value);
    if (defaultsNeeded && (driverDefaults.isLoading || driverDefaults.isError || !driverDefaults.data)) {
      setSubmitError('Förarens standardkrav kunde inte hämtas. Kontrollera anslutningen och försök igen, eller ange foto- och signaturkrav manuellt.');
      return;
    }

    const baseStart = new Date(scheduledStart);
    if (!scheduledStart || Number.isNaN(baseStart.getTime())) {
      setSubmitError('Ange ett giltigt startdatum och en starttid.');
      return;
    }

    const baseEnd = scheduledEnd ? new Date(scheduledEnd) : null;
    if (baseEnd && (Number.isNaN(baseEnd.getTime()) || baseEnd <= baseStart)) {
      setSubmitError('Sluttiden måste ligga efter starttiden.');
      return;
    }

    if (recurrenceEnabled && (!recurrenceEndDate || recurrenceEndDate < scheduledStart.slice(0, 10))) {
      setSubmitError('Seriens slutdatum får inte vara före det första uppdraget.');
      return;
    }
    setIsSubmitting(true);
    const durationMs = baseEnd ? baseEnd.getTime() - baseStart.getTime() : 0;
    const dates: { start: Date; end: Date | null }[] = [{ start: baseStart, end: baseEnd }];

    if (recurrenceEnabled && recurrenceEndDate) {
      const endLimit = new Date(recurrenceEndDate + 'T23:59:59');
      let nextStart = addInterval(baseStart, recurrenceFrequency);
      while (nextStart <= endLimit && dates.length < MAX_RECURRING_ASSIGNMENTS) {
        dates.push({ start: nextStart, end: baseEnd ? new Date(nextStart.getTime() + durationMs) : null });
        nextStart = addInterval(nextStart, recurrenceFrequency);
      }
      if (nextStart <= endLimit) {
        setIsSubmitting(false);
        toast.error(`En serie kan innehålla högst ${MAX_RECURRING_ASSIGNMENTS} uppdrag. Välj ett tidigare slutdatum.`);
        return;
      }
    }

    try {
      const payloads: TablesInsert<'assignments'>[] = dates.map(d => {
        const detailError = validateServiceDetails(serviceType, serviceDetails, toDateTimeLocal(d.start));
        if (detailError) throw new Error(detailError);
        const payload: TablesInsert<'assignments'> = {
          title: title.trim(),
          customer_id: customerId,
          address: buildAddress(pickupAddress, deliveryAddress),
          pickup_address: pickupAddress || null,
          delivery_address: deliveryAddress || null,
          service_type: serviceType || null,
          booking_request_id: bookingRequestId || null,
          instructions: buildServiceInstructions(serviceType, serviceDetails, instructions) || null,
          scheduled_start: d.start.toISOString(),
          scheduled_end: d.end ? d.end.toISOString() : null,
          assigned_driver_id: driverId,
          priority,
          admin_comment: adminComment || null,
          require_signature: requireSignature,
          require_photo: requirePhoto,
          tracking_enabled: trackingEnabled,
          cost: cost ? parseFloat(cost) : null,
          vehicle_id: vehicleId || null,
          order_id: orderId || null,
          ...(routeDemandValue ? { route_demand: routeDemandValue } : {}),
        };
        // Shipment columns are not in the generated types until Lovable regenerates them after migration 0002.
        return { ...payload, ...shipmentColumns } as TablesInsert<'assignments'>;
      });
      const createdAssignments = await createAssignments.mutateAsync(payloads);
      createdAssignments.forEach(assignment => notifyDriver(assignment, assignment.scheduled_start));

      if (bookingRequestId) {
        updateBookingRequest.mutate({ id: bookingRequestId, status: 'accepted', admin_note: 'Omgjord till uppdrag' });
      }

      toast.success(dates.length > 1 ? `${dates.length} uppdrag skapades.` : 'Uppdraget skapades.');
      navigate('/admin/assignments');
    } catch (error) {
      console.error('[AdminNewAssignment] create failed', error);
      const message = assignmentErrorMessage(error);
      setSubmitError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AdminLayout title="Nytt uppdrag">
      <Sheet open onOpenChange={open => { if (!open) navigate('/admin/assignments'); }}><SheetContent className="admin-panel"><SheetHeader className="mb-6 text-left"><SheetTitle>Nytt uppdrag</SheetTitle><SheetDescription>Fyll i körningen och tilldela en förare.</SheetDescription></SheetHeader><div>
          <div className="mb-4 flex flex-wrap gap-2">{bookingRequestId && <Badge variant="outline">Skapas från bokningsförfrågan</Badge>}{importedOrder && <Badge>Smart orderimport</Badge>}</div>
            <form onSubmit={handleSubmit} className="space-y-5">
              <details><summary className="min-h-11 cursor-pointer py-2 text-sm font-medium">Fyll i från en ordertext</summary><div>
                <div className="mb-3 flex items-center gap-2 font-semibold text-violet-950"><Sparkles className="h-4 w-4" /> Smart skapa från text</div>
                <Textarea value={smartInput} onChange={e => setSmartInput(e.target.value)} rows={4} placeholder="Klistra in t.ex. 'Hämta 2 pallar hos Byggmax Linköping imorgon kl 08:00 och kör till Motala. Ring kunden innan.'" />
                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-violet-900/70">Fyller i titel, uppdragstyp, adresser, tid och instruktioner som ett första förslag.</p>
                  <Button type="button" variant="secondary" onClick={applySmartInput}><Sparkles className="mr-2 h-4 w-4" /> Tolka och fyll i</Button>
                </div>
              </div></details>

              <div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2"><Label htmlFor="customer">Kund</Label><Select value={customerId} onValueChange={setCustomerId} required><SelectTrigger id="customer"><SelectValue placeholder="Välj kund" /></SelectTrigger><SelectContent>{(customers ?? []).map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
                  <div className="space-y-2"><Label htmlFor="title">Titel</Label><Input id="title" value={title} onChange={e => setTitle(e.target.value)} placeholder="T.ex. Kranbil till byggarbetsplats" required /></div>
                  <div className="space-y-2"><Label htmlFor="service-type">Uppdragstyp</Label><Select value={serviceType || 'none'} onValueChange={v => { setServiceType(v === 'none' ? '' : v); if (!title.trim() && v !== 'none') setTitle(v); }}><SelectTrigger id="service-type"><SelectValue placeholder="Välj typ" /></SelectTrigger><SelectContent><SelectItem value="none">Ej angivet</SelectItem>{serviceTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>

                </div>
              </div>

              <div><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="pickup">{serviceCategory(serviceType) ? 'Arbetsplats / hämtningsadress' : 'Hämtningsadress'}</Label><Input id="pickup" value={pickupAddress} onChange={e => setPickupAddress(e.target.value)} placeholder="Gata, ort, platsinfo" required /><GoogleAddressSearch label="Hämtningsadress" onSelect={setPickupAddress} /></div><div className="space-y-2"><Label htmlFor="delivery">Leveransadress</Label><Input id="delivery" value={deliveryAddress} onChange={e => setDeliveryAddress(e.target.value)} placeholder="Gata, ort, platsinfo" /><GoogleAddressSearch label="Leveransadress" onSelect={setDeliveryAddress} /></div></div><p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" /> Föraren ser rutten som: {buildAddress(pickupAddress, deliveryAddress) || '—'}</p></div>

              <AssignmentServiceFields service={serviceType} value={serviceDetails} onChange={setServiceDetails} />

              <ShipmentFields value={shipment} onChange={setShipment} routeDemand={routeDemand} onRouteDemandChange={setRouteDemand} />

              <div className="space-y-2"><Label htmlFor="instructions">Anteckning</Label><Textarea id="instructions" value={instructions} onChange={e => setInstructions(e.target.value)} placeholder="Portkod, hinder, öppettider, övrigt..." /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><div className="space-y-2"><Label htmlFor="date">Datum och starttid</Label><Input id="date" type="datetime-local" value={scheduledStart} onChange={e => setScheduledStart(e.target.value)} required /></div><div className="space-y-2"><Label htmlFor="end">Sluttid</Label><Input id="end" type="datetime-local" value={scheduledEnd} onChange={e => setScheduledEnd(e.target.value)} /></div></div>
              <div className="space-y-2"><Label>Prioritet</Label><div className="flex gap-2">{(['low', 'normal', 'urgent'] as const).map(p => <label key={p} className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer text-sm ${priority === p ? (p === 'urgent' ? 'border-destructive bg-destructive/5' : 'border-primary bg-primary/5') : 'border-border'}`}><input type="radio" name="priority" checked={priority === p} onChange={() => setPriority(p)} className="accent-primary" />{priorityLabels[p]}</label>)}</div></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><div className="space-y-2"><Label htmlFor="driver">Tilldela förare</Label><Select value={driverId} onValueChange={setDriverId} required><SelectTrigger id="driver"><SelectValue placeholder="Välj förare" /></SelectTrigger><SelectContent>{(drivers ?? []).map(d => <SelectItem key={d.id} value={d.id}>{d.full_name}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label>Fordon</Label><Select value={vehicleId || 'none'} onValueChange={v => setVehicleId(v === 'none' ? '' : v)}><SelectTrigger><SelectValue placeholder="Inget fordon" /></SelectTrigger><SelectContent><SelectItem value="none">Inget fordon</SelectItem>{(vehicles ?? []).map(v => <SelectItem key={v.id} value={v.id}>{v.name} {v.registration_number ? `(${v.registration_number})` : ''}</SelectItem>)}</SelectContent></Select></div></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><div className="space-y-2"><Label>Beställning</Label><Select value={orderId || 'none'} onValueChange={v => setOrderId(v === 'none' ? '' : v)}><SelectTrigger><SelectValue placeholder="Ingen beställning" /></SelectTrigger><SelectContent><SelectItem value="none">Ingen beställning</SelectItem>{(orders ?? []).filter(o => o.status === 'active').map(o => <SelectItem key={o.id} value={o.id}>{o.title}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label htmlFor="cost">Pris (kr)</Label><Input id="cost" type="number" step="0.01" min="0" value={cost} onChange={e => setCost(e.target.value)} placeholder="T.ex. 1500" /></div></div>
              <div className="space-y-2"><Label htmlFor="comment">Meddelande till föraren</Label><Textarea id="comment" value={adminComment} onChange={e => setAdminComment(e.target.value)} placeholder="Syns i förarappen..." /></div>
              <div className="border rounded-lg p-4 space-y-3"><p className="text-sm font-medium flex items-center gap-2"><PackageCheck className="h-4 w-4" /> Krav vid slutförande</p><p className="text-xs text-muted-foreground">Förval från företagets inställningar och vald förare. Du kan ändra kraven för just detta uppdrag.</p>{driverDefaults.usingDefaults && <p className="text-xs text-muted-foreground">Företaget saknar sparade förval. Foto och signatur krävs som standard, med eventuella anpassningar för föraren.</p>}<div className="flex items-center justify-between"><Label htmlFor="req-sig" className="cursor-pointer">Kräv mottagarsignatur</Label><Switch id="req-sig" checked={requireSignature} onCheckedChange={setRequireSignature} /></div><div className="flex items-center justify-between"><Label htmlFor="req-photo" className="cursor-pointer">Kräv fraktsedelsfoto</Label><Switch id="req-photo" checked={requirePhoto} onCheckedChange={setRequirePhoto} /></div><div className="flex items-center justify-between"><Label htmlFor="tracking-enabled" className="cursor-pointer">Avisera kund automatiskt</Label><Switch id="tracking-enabled" checked={trackingEnabled} onCheckedChange={setTrackingEnabled} /></div></div>
              <div className="border rounded-lg p-4 space-y-3"><div className="flex items-center justify-between"><Label>Upprepning</Label><Switch checked={recurrenceEnabled} onCheckedChange={setRecurrenceEnabled} /></div>{recurrenceEnabled && <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><Label>Frekvens</Label><Select value={recurrenceFrequency} onValueChange={v => setRecurrenceFrequency(v as RecurrenceFrequency)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="weekly">Varje vecka</SelectItem><SelectItem value="biweekly">Varannan vecka</SelectItem><SelectItem value="monthly">Varje månad</SelectItem></SelectContent></Select></div><div className="space-y-2"><Label htmlFor="recurrence-end">Upprepa till och med</Label><Input id="recurrence-end" type="date" value={recurrenceEndDate} onChange={e => setRecurrenceEndDate(e.target.value)} required={recurrenceEnabled} /></div></div>}</div>
              {submitError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{submitError}</p>}
              <div className="flex gap-2 pt-2"><Button type="submit" disabled={isSubmitting || createAssignments.isPending}>{isSubmitting ? 'Skapar...' : 'Skapa uppdrag'}</Button><Button type="button" variant="outline" onClick={() => navigate(-1)}>Avbryt</Button></div>
            </form>
      </div></SheetContent></Sheet>
    </AdminLayout>
  );
}
