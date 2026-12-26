import { usePageMeta } from '@/lib/use-page-meta';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { track } from '@/lib/track';
import { trackLeadSubmitted, type EventSource } from '@/lib/analytics';
import { CookieConsent } from '@/components/CookieConsent';
import { AuroraBrand } from '@/components/AuroraBrand';
import { MONTHLY_FEE_SEK, SETUP_FEE_SEK, formatSek } from '@/lib/transport-pricing';
import { HEARD_ABOUT_OPTIONS, heardAboutLabel, isHeardAbout, type HeardAbout } from '@/lib/lead-heard-about';
import '@/styles/public-workflows.css';

type DemoFormState = { contactPerson: string; companyName: string; email: string; phone: string };
const EMPTY_FORM: DemoFormState = { contactPerson: '', companyName: '', email: '', phone: '' };
const BENEFITS = [
  'Planera ett uppdrag tillsammans',
  'Se förarens arbetsdag i mobilen',
  'Följ tiden hela vägen till fakturaunderlaget',
  'Ställ frågor om just ert åkeri',
];

function utmParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    utm_source: params.get('utm_source') || null,
    utm_medium: params.get('utm_medium') || null,
    utm_campaign: params.get('utm_campaign') || null,
    utm_content: params.get('utm_content') || null,
  };
}

function DemoLeadForm({ source }: { source: Extract<EventSource, 'standalone_demo' | 'mobile_demo'> }) {
  const requestedTopics = source === 'standalone_demo' && typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).getAll('amne')
    : [];
  const timeReport = requestedTopics.length === 1 && requestedTopics[0] === 'tidrapportering';
  const [form, setForm] = useState(EMPTY_FORM);
  const [heardAbout, setHeardAbout] = useState<HeardAbout | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const started = useRef(false);

  const update = (field: keyof DemoFormState, value: string) => {
    if (!started.current) {
      started.current = true;
      track('demo_form_start', { source, first_field: field, page: window.location.pathname });
    }
    setForm((current) => ({ ...current, [field]: value }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setErrorMessage('');
    const required = form.contactPerson.trim() && form.companyName.trim() && form.email.trim();
    if (!required) {
      track('demo_validation_error', { source, field: 'required', page: window.location.pathname });
      setErrorMessage('Fyll i namn, företag och e-post.');
      const missing = (['contactPerson', 'companyName', 'email'] as const).find(field => !form[field].trim());
      document.getElementById(`${source}-${missing}`)?.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      track('demo_validation_error', { source, field: 'email', page: window.location.pathname });
      setErrorMessage('Ange en giltig e-postadress.');
      document.getElementById(`${source}-email`)?.focus();
      return;
    }

    track('demo_submit_attempt', { source, has_phone: Boolean(form.phone.trim()), page: window.location.pathname });
    setSubmitting(true);
    const message = `Demobokning från ${source}. Kunden önskar kontakt för en kostnadsfri 15-minutersdemo.`
      + (timeReport ? ' Visa tidrapportering för ett pass över midnatt med rast.' : '');

    try {
      const baseLead = {
        contact_person: form.contactPerson.trim(), company_name: form.companyName.trim(),
        email: form.email.trim(), phone: form.phone.trim() || null, message,
        ...utmParams(), lead_score: 25,
      };
      const referralLabel = heardAboutLabel(heardAbout);
      const notificationMessage = referralLabel ? `${message}\n\nHittade oss via: ${referralLabel}` : message;
      const { error } = await supabase.from('leads').insert({
        ...baseLead,
        ...(heardAbout ? { heard_about: heardAbout } : {}),
      });
      // Only a missing-column rejection guarantees that no row was created.
      // Older installations can retain the referral in the lead message.
      if (error && heardAbout && ['PGRST204', '42703'].includes(error.code) && /\bheard_about\b/.test(error.message)) {
        const fallback = await supabase.from('leads').insert({ ...baseLead, message: notificationMessage });
        if (fallback.error) throw fallback.error;
      } else if (error) throw error;

      trackLeadSubmitted(source);

      void supabase.functions.invoke('send-email', {
        body: { to: 'info@auroramedia.se', templateName: 'new-lead-notification', templateData: {
          companyName: form.companyName.trim(), contactPerson: form.contactPerson.trim(),
          email: form.email.trim(), phone: form.phone.trim() || null,
          message: notificationMessage,
        } },
      }).catch(() => { /* The lead is saved; notification retries must not resubmit it. */ });

      track('demo_submit_success', { source, has_phone: Boolean(form.phone.trim()), page: window.location.pathname });
      setSubmitted(true);
    } catch (error: unknown) {
      const messageText = error instanceof Error ? error.message : 'unknown';
      track('demo_submit_error', { source, message: messageText, page: window.location.pathname });
      setErrorMessage('Något gick fel. Försök igen eller mejla info@auroramedia.se.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) return (
    <div className="py-8 text-center" role="status" aria-live="polite">
      <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
      <h2 className="mt-4 text-2xl font-black text-slate-950">Tack! Vi har fått din förfrågan.</h2>
      <p className="mx-auto mt-3 max-w-md text-slate-600">Vi återkommer via e-post eller telefon för att bekräfta en tid som passar.</p>
    </div>
  );

  const fields: Array<{ key: keyof DemoFormState; label: string; placeholder: string; type?: string }> = [
    { key: 'contactPerson', label: 'Ditt namn *', placeholder: 'För- och efternamn' },
    { key: 'companyName', label: 'Företag *', placeholder: 'Företagsnamn' },
    { key: 'email', label: 'E-post *', placeholder: 'namn@foretag.se', type: 'email' },
    { key: 'phone', label: 'Telefon', placeholder: '070-123 45 67', type: 'tel' },
  ];

  return (
    <form onSubmit={submit} className="space-y-4" noValidate aria-describedby={errorMessage ? `${source}-error` : undefined}>
      {timeReport && <p className="text-sm font-semibold">Vi går igenom tidrapportering för ett pass över midnatt med rast.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(({ key, label, placeholder, type }) => (
          <div key={key} className="space-y-1.5">
            <Label htmlFor={`${source}-${key}`}>{label}</Label>
            <Input id={`${source}-${key}`} type={type} value={form[key]} placeholder={placeholder}
              name={key} aria-describedby={errorMessage ? `${source}-error` : undefined} aria-required={key !== 'phone'} autoComplete={key === 'contactPerson' ? 'name' : key === 'companyName' ? 'organization' : key === 'phone' ? 'tel' : 'email'}
              onChange={(event) => update(key, event.target.value)} maxLength={key === 'email' ? 255 : key === 'companyName' ? 150 : 100} />
          </div>
        ))}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${source}-heard-about`}>Hur hittade du oss? <span className="font-normal text-muted-foreground">(valfritt)</span></Label>
        <select id={`${source}-heard-about`} name="heard_about" value={heardAbout ?? ''}
          className="flex min-h-12 w-full rounded-md border border-input bg-background px-3 py-2 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
          onChange={({ target }) => setHeardAbout(isHeardAbout(target.value) ? target.value : null)}>
          <option value="">Välj ett alternativ</option>
          {HEARD_ABOUT_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      {errorMessage && <p id={`${source}-error`} className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700" role="alert">{errorMessage}</p>}
      <Button type="submit" size="lg" disabled={submitting} className="h-12 w-full rounded-xl bg-[#123b88] text-base font-black text-white hover:bg-[#0f2f6e]">
        <Send className="mr-2 h-4 w-4" />{submitting ? 'Skickar...' : 'Boka kostnadsfri demo'}
      </Button>
      <p className="text-center text-xs text-slate-500">15 minuter · Ingen bindningstid · Ingen betalning</p>
    </form>
  );
}

export function StandaloneDemoPage() {
  usePageMeta({
    title: 'Boka en demo på 15 minuter | Aurora Transport',
    description: 'Se hur ert åkeri kan planera en körning, rapportera tid och ta fram fakturaunderlag. Boka en kostnadsfri visning av Aurora Transport.',
    canonical: 'https://auroratransport.se/boka-demo',
  });
  useEffect(() => {
    document.documentElement.lang = 'sv';
    track('demo_page_view', { page: window.location.pathname });
  }, []);

  return (
    <div className="aurora-public-workflow aurora-demo-page">
      <header className="workflow-header"><a href="/" aria-label="Aurora Transport – startsida"><AuroraBrand /></a><a href="/" className="workflow-back-link">Till startsidan <ArrowRight size={16} aria-hidden="true" /></a></header>
      <main className="workflow-demo-layout" id="main-content">
        <section className="workflow-intro">
          <p className="workflow-eyebrow">En personlig genomgång</p>
          <h1>Se Aurora Transport<br /><span>på 15 minuter.</span></h1>
          <p className="workflow-lead">Så kan en vanlig arbetsdag bli enklare. Vi visar planering, förarapp och fakturaunderlag med utgångspunkt i er verksamhet.</p>
          <ol className="workflow-demo-agenda">{BENEFITS.map((item, index) => <li key={item}><span aria-hidden="true">0{index + 1}</span>{item}</li>)}</ol>
          <div className="workflow-price-note"><p><strong>{formatSek(MONTHLY_FEE_SEK)}/mån</strong> för hela åkeriet.</p><p>Startavgift {formatSek(SETUP_FEE_SEK)}. Priser exkl. moms. Obegränsat antal förare och ingen bindningstid.</p><a href="/vad-kostar-transportledningssystem">Se hela prisbilden <ArrowRight size={15} aria-hidden="true" /></a></div>
        </section>
        <section className="workflow-form-card" aria-labelledby="demo-form-heading">
          <p className="workflow-eyebrow">Kostnadsfritt · 15 minuter</p>
          <h2 id="demo-form-heading">Låt oss visa dig.</h2>
          <p>Berätta vilka ni är så hittar vi en tid som passar.</p>
          {import.meta.env.SSR ? (
            <p className="workflow-contact-alternative">Mejla ditt namn, företag och en tid som passar till <a href="mailto:info@auroramedia.se?subject=Demo%20av%20Aurora%20Transport">info@auroramedia.se</a> så bekräftar vi visningen.</p>
          ) : <div className="workflow-form-fields"><DemoLeadForm source="standalone_demo" /></div>}
          <div className="workflow-form-footer"><a href="/privacy">Så hanterar vi dina uppgifter</a><a href="/boka">Söker du ditt åkeris bokningssida?</a></div>
        </section>
      </main>
      <footer className="workflow-footer"><span>Aurora Media AB</span><a href="mailto:info@auroramedia.se">info@auroramedia.se</a><a href="/villkor">Villkor</a></footer>
      <CookieConsent />
    </div>
  );
}

export function MobileConversionShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const pathname = window.location.pathname;
  const isLanding = pathname === '/' || pathname === '/en';

  useEffect(() => {
    if (!isLanding) return;
    const button = document.querySelector<HTMLButtonElement>('header button[aria-label="Meny"], header button[aria-label="Menu"]');
    if (!button) return;
    const toggle = () => setMenuOpen((open) => !open);
    button.addEventListener('click', toggle);
    button.setAttribute('aria-controls', 'mobile-conversion-navigation');
    return () => button.removeEventListener('click', toggle);
  }, [isLanding]);

  useEffect(() => {
    document.querySelector<HTMLButtonElement>('header button[aria-controls="mobile-conversion-navigation"]')?.setAttribute('aria-expanded', String(menuOpen));
  }, [menuOpen]);

  if (!isLanding) return null;
  const scrollTo = (id: string) => { document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); setMenuOpen(false); };
  const openDemo = (source: string) => { track('demo_cta_click', { source, page: pathname }); setMenuOpen(false); setDemoOpen(true); };

  return (
    <>
      {menuOpen && <div id="mobile-conversion-navigation" className="fixed inset-x-0 top-16 z-[70] border-b border-slate-200 bg-white p-4 shadow-xl md:hidden">
        <nav className="grid gap-2" aria-label="Mobilmeny">
          {[['funktioner', 'Funktioner'], ['flode', 'Så fungerar det'], ['pris', 'Pris'], ['faq', 'Vanliga frågor']].map(([id, label]) => <button key={id} onClick={() => scrollTo(id)} className="rounded-xl px-4 py-3 text-left text-sm font-black text-slate-700 hover:bg-slate-50">{label}</button>)}
          <Button onClick={() => openDemo('mobile_menu')} className="mt-2 h-12 rounded-xl bg-[#123b88] font-black text-white hover:bg-[#0f2f6e]">Boka demo</Button>
          <a href="/login" className="rounded-xl px-4 py-3 text-center text-sm font-black text-slate-600">Logga in</a>
        </nav>
      </div>}
      <div className="home-mobile-cta fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-12px_36px_rgba(15,23,42,0.14)] backdrop-blur md:hidden">
        <Button onClick={() => openDemo('mobile_sticky')} className="h-12 w-full rounded-xl bg-[#123b88] text-base font-black text-white hover:bg-[#0f2f6e]">Boka kostnadsfri demo <ArrowRight className="ml-2 h-4 w-4" /></Button>
      </div>
      {demoOpen && <div className="fixed inset-0 z-[200] overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm md:hidden" role="dialog" aria-modal="true" aria-labelledby="mobile-demo-title">
        <div className="mx-auto mt-8 max-w-lg rounded-[2rem] bg-white p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-4"><div><h2 id="mobile-demo-title" className="text-2xl font-black text-slate-950">Boka 15 min demo</h2><p className="mt-2 text-sm leading-6 text-slate-600">Tre obligatoriska fält. Vi återkommer och bekräftar en tid.</p></div>
            <button onClick={() => setDemoOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Stäng demoformulär"><X className="h-5 w-5" /></button></div>
          <div className="mt-6"><DemoLeadForm source="mobile_demo" /></div>
        </div>
      </div>}
    </>
  );
}
