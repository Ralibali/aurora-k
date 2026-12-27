import { SwedishDateInput } from '@/components/ui/swedish-date-input';
import { usePageMeta } from '@/lib/use-page-meta';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, CheckCircle2, Loader2, Send, UploadCloud } from 'lucide-react';
import { AuroraBrand } from '@/components/AuroraBrand';
import '@/styles/public-workflows.css';

const serviceTypes = ['Kranbil', 'Budbil', 'Tippbil', 'Krokbil', 'TMA-skydd', 'Byggsäck', 'Maskintransport', 'Annat uppdrag'];
const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_FILE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

const brandedPages: Record<string, { name: string; description: string }> = {
  kranbilsakarna: { name: 'Kranbilsåkarna', description: 'Skicka in komplett underlag för kranbil, bygglogistik och transport.' },

};

type FormState = {
  serviceType: string;
  pickupAddress: string;
  deliveryAddress: string;
  preferredDate: string;
  preferredTime: string;
  urgent: boolean;
  cargo: string;
  weight: string;
  liftNeeded: string;
  obstacles: string;
  company: string;
  contactName: string;
  phone: string;
  email: string;
  orgNumber: string;
  notes: string;
};

const initialForm: FormState = {
  serviceType: '', pickupAddress: '', deliveryAddress: '', preferredDate: '', preferredTime: '', urgent: false,
  cargo: '', weight: '', liftNeeded: '', obstacles: '', company: '', contactName: '', phone: '', email: '', orgNumber: '', notes: '',
};

function buildDescription(form: FormState, attachmentPaths: string[], brandName: string) {
  return [
    `Publik bokningssida: ${brandName}`,
    `Uppdragstyp: ${form.serviceType}`,
    `Hämtning: ${form.pickupAddress}`,
    `Leverans: ${form.deliveryAddress || 'Ej angivet'}`,
    `Önskad tid: ${form.preferredDate} ${form.preferredTime}`.trim(),
    `Brådskande: ${form.urgent ? 'Ja' : 'Nej'}`,
    `Gods/uppdrag: ${form.cargo}`,
    `Vikt/volym: ${form.weight || 'Ej angivet'}`,
    `Behövs lyft: ${form.liftNeeded || 'Ej angivet'}`,
    `Hinder på plats: ${form.obstacles || 'Ej angivet'}`,
    `Organisationsnummer: ${form.orgNumber || 'Ej angivet'}`,
    `Bilagor: ${attachmentPaths.length ? attachmentPaths.join(', ') : 'Inga'}`,
    `Övrigt: ${form.notes || '—'}`,
  ].join('\n');
}

function validateFiles(files: File[]) {
  if (files.length > MAX_FILES) throw new Error(`Du kan bifoga högst ${MAX_FILES} filer.`);
  for (const file of files) {
    if (!ALLOWED_FILE_TYPES.has(file.type)) throw new Error(`${file.name} har ett filformat som inte stöds.`);
    if (file.size > MAX_FILE_SIZE) throw new Error(`${file.name} är större än 10 MB.`);
  }
}

export default function PublicBookingPage() {
  const { slug } = useParams();
  const brand = useMemo(() => slug && Object.hasOwn(brandedPages, slug) ? brandedPages[slug] : {
    name: slug ?? 'Transportförfrågan',
    description: 'Använd länken från ditt åkeri för att skicka en förfrågan. Aurora Transport tillhandahåller bokningssystemet.',
  }, [slug]);
  usePageMeta({
    title: slug ? 'Transportförfrågan | ' + brand.name : 'Transportörens bokningssida | Aurora Transport',
    noindex: true,
    description: brand.description,
    canonical: 'https://auroratransport.se' + (slug ? '/boka/' + encodeURIComponent(slug) : '/boka'),
  });
  const [form, setForm] = useState<FormState>(initialForm);
  const [files, setFiles] = useState<File[]>([]);
  const [website, setWebsite] = useState('');
  const [requestId] = useState(() => crypto.randomUUID());
  const [uploadNonce] = useState(() => crypto.randomUUID());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [missingUploads, setMissingUploads] = useState(false);
  const [formError, setFormError] = useState('');
  const [invalidField, setInvalidField] = useState<keyof FormState | null>(null);

  const update = (key: keyof FormState, value: string | boolean) => setForm(prev => ({ ...prev, [key]: value }));

  const handleFiles = (selected: File[]) => {
    try {
      validateFiles(selected);
      setFiles(selected);
    } catch (error) {
      setFiles([]);
      toast.error(error instanceof Error ? error.message : 'Bilagorna kunde inte användas.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !slug) return;
    setFormError('');
    setInvalidField(null);
    const requiredFields = [
      ['serviceType', 'Välj typ av uppdrag.'],
      ['pickupAddress', 'Ange hämtningsadress.'],
      ['preferredDate', 'Välj önskat datum.'],
      ['cargo', 'Beskriv vad som ska transporteras.'],
      ['contactName', 'Ange kontaktperson.'],
      ['phone', 'Ange telefonnummer.'],
      ['email', 'Ange e-postadress.'],
    ] as const;
    const missing = requiredFields.find(([field]) => !form[field].trim());
    if (missing) {
      setFormError(missing[1]);
      setInvalidField(missing[0]);
      document.getElementById(`booking-${missing[0]}`)?.focus();
      return;
    }
    const time = document.getElementById('booking-preferredTime') as HTMLInputElement | null;
    if (time && !time.checkValidity()) {
      setFormError('Ange önskad tid i formatet TT:MM eller lämna fältet tomt.');
      setInvalidField('preferredTime');
      time.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFormError('Ange en giltig e-postadress.');
      setInvalidField('email');
      document.getElementById('booking-email')?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      validateFiles(files);
      const attachmentPaths = files.map((file,index) => {
        const name = file.name.replace(/[^a-zA-Z0-9._-]/g,'-').replace(/\.{2,}/g,'-').slice(-150) || 'bilaga';
        return `public/${requestId}/${index}-${name}`;
      });
      const title = `${form.serviceType} - ${form.pickupAddress}`;
      const description = buildDescription(form, attachmentPaths, brand.name);
      const preferredDate = `${form.preferredDate}${form.preferredTime ? ` ${form.preferredTime}` : ''}`;
      const { data, error } = await supabase.functions.invoke('public-booking', {
        body: {
          request_id: requestId,
          upload_nonce: uploadNonce,
          website,
          slug,
          customer_name: form.company || form.contactName,
          customer_email: form.email,
          customer_phone: form.phone,
          preferred_date: preferredDate,
          title,
          description,
          attachment_paths: attachmentPaths,
        },
      });
      if (error) {
        const detail = error.context instanceof Response
          ? await error.context.json().catch(() => null)
          : null;
        throw new Error(typeof detail?.error === 'string'
          ? detail.error
          : 'Kunde inte skicka förfrågan. Kontrollera anslutningen och försök igen.');
      }
      if (!data?.order_number) throw new Error('Bokningen saknar ordernummer. Försök igen.');

      if (files.length) {
        // Older booking endpoints can accept the request but provide no upload
        // grants. Keep the receipt and never attempt an unsigned upload.
        if (!Array.isArray(data.uploads) || data.uploads.length === 0) {
          setMissingUploads(true);
          setOrderNumber(data.order_number);
          return;
        }
        const grants = Array.isArray(data.uploads) ? data.uploads : [];
        if (grants.length !== files.length) throw Error(`Förfrågan ${data.order_number} är mottagen. Bilagorna kunde inte sparas. Behåll filvalet och försök igen.`);
        for (const [index,file] of files.entries()) {
          const grant = grants.find((item: {path:string}) => item.path === attachmentPaths[index]);
          if (!grant) throw Error(`Förfrågan ${data.order_number} är mottagen. Behåll ursprungligt filval och försök igen.`);
          if (grant.token === null) continue;
          if (typeof grant.token !== 'string' || !grant.token) {
            throw Error(`Förfrågan ${data.order_number} är mottagen. Bilagan kunde inte sparas. Försök igen.`);
          }
          const upload = await supabase.storage.from('booking-attachments').uploadToSignedUrl(grant.path, grant.token, file, {contentType:file.type});
          if (upload.error) throw Error(`Förfrågan ${data.order_number} är mottagen. Bilagan kunde inte sparas. Försök igen.`);
        }
      }
      setOrderNumber(data.order_number);
      toast.success(data.duplicate ? 'Förfrågan var redan mottagen.' : 'Förfrågan skickad!');
    } catch (error: unknown) {
      setFormError(error instanceof Error ? error.message : 'Kunde inte skicka förfrågan. Försök igen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!slug) {
    return (
      <main className="aurora-public-workflow workflow-booking-page" id="main-content">
        <header className="workflow-header"><Link to="/" aria-label="Aurora Transport – startsida"><AuroraBrand /></Link></header>
        <section className="workflow-booking-intro">
          <h1>Öppna länken från ditt åkeri</h1>
          <p>Varje transportör har en egen bokningssida. Be åkeriet om länken så att din förfrågan kommer till rätt företag.</p>
          <p>Aurora Transport är systemet som åkeriet använder. Det är åkeriet som utför transporten.</p>
          <Link className="workflow-demo-link" to="/boka-demo">Driver du ett åkeri? Boka en demo av systemet.</Link>
        </section>
      </main>
    );
  }

  if (orderNumber) {
    return (
      <main className="aurora-public-workflow workflow-success">
        <Card className="mx-auto max-w-xl border-border bg-card text-foreground">
          <CardContent className="p-8 text-center">
            <CheckCircle2 className="mx-auto mb-5 h-12 w-12 text-success" aria-hidden="true" />
            <h1 className="text-3xl font-bold">Tack! Vi har tagit emot din förfrågan.</h1>
            <p className="mt-3 text-muted-foreground">Ordernummer: <span className="font-semibold tabular-nums text-foreground">{orderNumber}</span></p>
            {missingUploads && <p role="alert" className="mt-4 rounded-[24px] border border-warning/30 bg-warning/10 p-4 text-left text-sm text-warning">
              Bilagorna kunde inte skickas. Kontakta transportören och ange ordernumret för att komplettera med filerna. Du behöver inte skicka förfrågan igen.
            </p>}
            <p className="mt-4 text-muted-foreground">Vi granskar uppdraget och återkommer med bekräftelse, pris eller kompletterande frågor.</p>
            <Button asChild className="mt-6"><a href={`/boka/${encodeURIComponent(slug)}`}>Skicka ny förfrågan</a></Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="aurora-public-workflow workflow-booking-page" id="main-content">
      <header className="workflow-header"><Link to="/" aria-label="Aurora Transport – startsida"><AuroraBrand /></Link><Link to="/" className="workflow-back-link"><ArrowLeft size={16} aria-hidden="true" /> Till startsidan</Link></header>
      <section className="workflow-booking-intro">
        <p className="workflow-eyebrow">{brand.name} · Transportförfrågan</p>
        <h1>Skicka en förfrågan till transportören</h1>
        <p>Beskriv vad som behöver transporteras, var och när. Transportören återkommer med pris och bekräftelse.</p>
        <p>Du använder åkeriets bokningssida i Aurora Transport. Kontrollera att du fått länken från rätt åkeri.</p>
      </section>

      <form onSubmit={handleSubmit} noValidate aria-describedby={formError ? "booking-error" : undefined} className="workflow-booking-form">
        <div className="absolute left-[-10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
          <Label htmlFor="website">Webbplats</Label>
          <Input id="website" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} />
        </div>

        <Card className="workflow-booking-section workflow-booking-services">
          <CardHeader><CardTitle className="workflow-section-title"><span>01</span> Typ av uppdrag</CardTitle></CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {serviceTypes.map((type, index) => (
              <button key={type} id={index === 0 ? "booking-serviceType" : undefined} type="button" aria-pressed={form.serviceType === type} aria-describedby={invalidField === 'serviceType' ? 'booking-error' : undefined} onClick={() => update('serviceType', type)} className="workflow-service-choice">
                <span>{type}</span>{form.serviceType === type && <CheckCircle2 size={17} aria-hidden="true" />}
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="workflow-booking-section">
          <CardHeader><CardTitle className="workflow-section-title"><span>02</span> Var och när?</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="booking-pickupAddress">Hämtningsadress *</Label><Input id="booking-pickupAddress" name="pickupAddress" aria-invalid={invalidField === 'pickupAddress'} aria-describedby={invalidField === 'pickupAddress' ? 'booking-error' : undefined} autoComplete="street-address" aria-required="true" value={form.pickupAddress} onChange={e => update('pickupAddress', e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="booking-deliveryAddress">Leveransadress</Label><Input id="booking-deliveryAddress" name="deliveryAddress" autoComplete="off" value={form.deliveryAddress} onChange={e => update('deliveryAddress', e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="booking-preferredDate">Önskat datum *</Label><SwedishDateInput type="date" id="booking-preferredDate" name="preferredDate" aria-invalid={invalidField === 'preferredDate'} aria-describedby={invalidField === 'preferredDate' ? 'booking-error' : undefined} aria-required="true" value={form.preferredDate} onValueChange={value => update('preferredDate', value)} /></div>
            <div className="space-y-2"><Label htmlFor="booking-preferredTime">Önskad tid</Label><SwedishDateInput type="time" id="booking-preferredTime" name="preferredTime" value={form.preferredTime} onValueChange={value => update('preferredTime', value)} /></div>
            <label className="flex items-center gap-2 rounded-xl border p-3 text-sm"><input type="checkbox" checked={form.urgent} onChange={e => update('urgent', e.target.checked)} /> Brådskande uppdrag</label>
          </CardContent>
        </Card>

        <Card className="workflow-booking-section">
          <CardHeader><CardTitle className="workflow-section-title"><span>03</span> Uppdragsinformation</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2"><Label htmlFor="booking-cargo">Vad ska transporteras? *</Label><Textarea id="booking-cargo" name="cargo" aria-invalid={invalidField === 'cargo'} aria-describedby={invalidField === 'cargo' ? 'booking-error' : undefined} aria-required="true" value={form.cargo} onChange={e => update('cargo', e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="booking-weight">Vikt/volym</Label><Input id="booking-weight" name="weight" value={form.weight} onChange={e => update('weight', e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="booking-liftNeeded">Behövs lyft?</Label><Input id="booking-liftNeeded" name="liftNeeded" value={form.liftNeeded} onChange={e => update('liftNeeded', e.target.value)} /></div>
            <div className="space-y-2 md:col-span-2"><Label htmlFor="booking-obstacles">Hinder på plats</Label><Textarea id="booking-obstacles" name="obstacles" value={form.obstacles} onChange={e => update('obstacles', e.target.value)} /></div>
          </CardContent>
        </Card>

        <Card className="workflow-booking-section workflow-booking-contact">
          <CardHeader><CardTitle className="workflow-section-title"><span>04</span> Kontakt och filer</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="booking-company">Företag</Label><Input id="booking-company" name="company" autoComplete="organization" value={form.company} onChange={e => update('company', e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="booking-contactName">Kontaktperson *</Label><Input id="booking-contactName" name="contactName" aria-invalid={invalidField === 'contactName'} aria-describedby={invalidField === 'contactName' ? 'booking-error' : undefined} autoComplete="name" aria-required="true" value={form.contactName} onChange={e => update('contactName', e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="booking-phone">Telefon *</Label><Input id="booking-phone" name="phone" aria-invalid={invalidField === 'phone'} aria-describedby={invalidField === 'phone' ? 'booking-error' : undefined} autoComplete="tel" type="tel" aria-required="true" value={form.phone} onChange={e => update('phone', e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="booking-email">E-post *</Label><Input type="email" id="booking-email" name="email" aria-invalid={invalidField === 'email'} aria-describedby={invalidField === 'email' ? 'booking-error' : undefined} autoComplete="email" aria-required="true" value={form.email} onChange={e => update('email', e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="booking-orgNumber">Organisationsnummer</Label><Input id="booking-orgNumber" name="orgNumber" value={form.orgNumber} onChange={e => update('orgNumber', e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="booking-files">Bilagor</Label>
              <div className="relative flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm focus-within:ring-2">
                <UploadCloud size={18} aria-hidden="true" /> Välj filer
                <input className="absolute inset-0 h-full w-full cursor-pointer opacity-0" id="booking-files" type="file" aria-describedby="booking-file-help" accept="image/jpeg,image/png,image/webp,application/pdf" multiple onChange={e => handleFiles(Array.from(e.target.files || []))} />
              </div></div>
            <p id="booking-file-help" className="text-xs text-muted-foreground md:col-span-2">Högst 5 filer och 10 MB per fil. JPG, PNG, WebP eller PDF.</p>
            <div className="space-y-2 md:col-span-2"><Label htmlFor="booking-notes">Övrigt</Label><Textarea id="booking-notes" name="notes" value={form.notes} onChange={e => update('notes', e.target.value)} /></div>
            {files.length > 0 && <div className="md:col-span-2 rounded-xl bg-muted p-3 text-sm"><UploadCloud className="mr-2 inline h-4 w-4" /> {files.length} fil(er) valda</div>}
          </CardContent>
        </Card>

        {formError && <p id="booking-error" role="alert" className="rounded-2xl border border-destructive/50 bg-destructive/15 p-4 text-sm text-foreground">{formError}</p>}
        <p className="workflow-submit-note">Detta är en förfrågan. Transporten bokas först när ni har fått en bekräftelse.</p>
        <Button type="submit" size="lg" disabled={isSubmitting} className="workflow-submit h-14 w-full text-base">
          {isSubmitting ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Send className="mr-2 h-5 w-5" />}
          {isSubmitting ? 'Skickar förfrågan…' : 'Skicka transportförfrågan'}
        </Button>
      </form>
    </main>
  );
}
