import { ProductScreenshot } from '@/components/ProductScreenshot';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { buyerGuide, comparisons, priceGuide } from '@/content/buyer-comparisons';
import { HomeHero } from '@/components/HomeHero';
import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';
import { BookingProductPreview, DispatchProductPreview, FinanceProductPreview, RouteProductPreview, StageName, type Stage } from '@/components/ProductPreviews';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { useJsonLd } from '@/lib/use-json-ld';
import { usePageMeta } from '@/lib/use-page-meta';
import { useHreflang } from '@/lib/use-hreflang';
import { landingCopy, type Lang } from '@/i18n/landing';
import { MONTHLY_FEE_SEK, SETUP_FEE_SEK, formatSek } from '@/lib/transport-pricing';
import { TRIAL_DAYS } from '@/lib/trial';

const DemoBookingModal = lazy(() => import('@/components/DemoBookingModal').then(module => ({ default: module.DemoBookingModal })));
const RoiCalculator = lazy(() => import('@/components/RoiCalculator').then(module => ({ default: module.RoiCalculator })));

export default function LandingPageV3() {
  const location = useLocation();
  const navigate = useNavigate();
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [roiOpen, setRoiOpen] = useState(false);
  const lang: Lang = location.pathname.startsWith('/en') ? 'en' : 'sv';
  const t = landingCopy[lang];
  const canonical = lang === 'en' ? t.hreflang.en : t.hreflang.sv;
  const copy = (sv: string, en: string) => lang === 'en' ? en : sv;
  const demoPath = lang === 'en' ? '/en/book' : '/boka-demo';
  const setup = lang === 'sv' ? formatSek(SETUP_FEE_SEK) : `SEK ${SETUP_FEE_SEK.toLocaleString('en-GB')}`;

  useBreadcrumbJsonLd(useMemo(() => [{ name: t.nav.breadcrumbHome, url: canonical }], [t, canonical]));
  usePageMeta({ title: t.meta.title, description: t.meta.description, canonical, ogImage: 'https://auroratransport.se/og-image.png' });
  useHreflang(useMemo(() => ({ sv: t.hreflang.sv, en: t.hreflang.en }), [t]), t.htmlLang);
  useJsonLd('faqpage', useMemo(() => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: t.faq.items.map(item => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a } })) }), [t.faq.items]));
  useEffect(() => { if (location.pathname === '/en/book') setDemoModalOpen(true); }, [location.pathname]);

  const stages: [Stage, string, string][] = [
    ['ask', copy('Förfrågan', 'Request'), copy('Kunden bokar', 'The customer books')],
    ['plan', copy('Planerat', 'Planned'), copy('Kontoret väljer förare', 'The office picks a driver')],
    ['drive', copy('På väg', 'On the road'), copy('Föraren startar och stoppar', 'The driver starts and stops')],
    ['bill', copy('Klart', 'Done'), copy('Underlaget är redo att granska', 'The record is ready to review')],
  ];
  const steps = [
    { title: copy('Skapa företaget', 'Set up your business'), body: copy('Lägg in företagets uppgifter. Du får en egen arbetsyta att prova i lugn och ro.', 'Add your company details and explore your own workspace at your own pace.') },
    { title: copy('Bjud in förarna', 'Invite your drivers'), body: copy('Förarna får en inbjudan och loggar in med sina egna konton i mobilen.', 'Drivers receive an invitation and use their own accounts on their phones.') },
    { title: copy('Planera första körningen', 'Plan the first job'), body: copy('Skapa ett uppdrag, välj förare och samla adresser, tider och instruktioner.', 'Create a job, assign a driver and keep addresses, times and instructions together.') },
    { title: copy('Stäm av och fakturera', 'Review and invoice'), body: copy('Följ upp utförda körningar och granska tider, priser och tillägg inför fakturering.', 'Follow up completed jobs and review times, prices and extras before invoicing.') },
  ];

  return (
    <div className="marketing-page">
      <MarketingHeader lang={lang} onBookDemo={() => setDemoModalOpen(true)} />
      <main id="main-content">
        <HomeHero lang={lang} onBookDemo={() => setDemoModalOpen(true)} />

        <section className="section" id="funktioner"><div className="marketing-container">
          <div className="section-head"><h2>{copy('Från första förfrågan till färdigt fakturaunderlag.', 'From the first request to complete invoice records.')}</h2><p>{copy('Slipp leta efter körorder i ett Excel-ark, ändringar i en chatt och tidrapporter på papper. Aurora Transport samlar arbetsdagen för kontoret och förarna.', 'Stop searching spreadsheets for job orders, chats for changes and paperwork for timesheets. Aurora Transport brings the working day together for the office and the drivers.')}{lang === 'sv' && <> Läs <Link to="/akeri-system" className="underline underline-offset-4">vad ett åkerisystem ska klara</Link> eller <Link to="/transportledningssystem" className="underline underline-offset-4">vad ett transportledningssystem är</Link>.</>}</p></div>
          <div className="journey"><p className="journey-title">{copy('Ett uppdrag. Samma information, hela vägen.', 'One assignment. The same information, all the way.')}</p><ol>{stages.map(([stage, name, detail]) => <li key={stage} className={`tone-${stage}`}><span className="journey-beads" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <i key={i} className="bead" />)}</span><b>{name}</b><span>{detail}</span></li>)}</ol></div>
        </div></section>

        <section className="marketing-container chapters" aria-label={copy('Så fungerar Aurora Transport', 'How Aurora Transport works')}>
          <section className="chapter" id="bokning"><div className="chapter-text"><StageName stage="ask">{copy('Bokningsförfrågningar', 'Booking requests')}</StageName><h2>{copy('Gör det enkelt att bli er kund.', 'Make it easy to become your customer.')}</h2><p>{copy('Ta emot önskemål om transporter via bokningsformuläret eller kundportalen. Kontaktuppgifter, adresser och gods samlas i en förfrågan som kontoret kan granska.', 'Receive transport requests through the booking form or customer portal. Contact details, addresses and cargo come together in a request for the office to review.')}</p><div className="chapter-links"><Link to={copy('/tjanster', '#flode')} className="marketing-text-link">{copy('Se bokningsflödet', 'How to get started')}</Link></div></div><BookingProductPreview lang={lang} /></section>
          <section className="chapter" id="dispatch"><div className="chapter-text"><StageName stage="plan">{copy('Transportledning', 'Dispatch')}</StageName><h2>{copy('Få grepp om dagen. Direkt.', 'Get a clear view of the day.')}</h2><p>{copy('Fördela uppdrag mellan förare och fordon. Se vad som är planerat, vad som pågår och vad som behöver din uppmärksamhet, utan att hoppa mellan olika system.', 'Assign jobs to drivers and vehicles. See what is planned, what is in progress and what needs your attention without switching between systems.')}</p><div className="chapter-links"><Link to={copy('/transportplanering', '#flode')} className="marketing-text-link">{copy('Utforska planeringen', 'Set up your first job')}</Link></div></div>{lang === 'sv' ? <ProductScreenshot view="calendar" embedded /> : <DispatchProductPreview lang={lang} />}</section>
          <section className="chapter" id="korplan"><div className="chapter-text"><StageName stage="drive">{copy('Körorder i mobilen', 'Mobile job orders')}</StageName><h2>{copy('Nästa stopp. Nästa steg. Helt tydligt.', 'The next stop. The next step. Clear.')}</h2><p>{copy('Föraren har adresser, tider och instruktioner nära till hands. Start och stopp registreras på rätt uppdrag, och leveransbeviset följer med tillbaka till kontoret.', 'Drivers have addresses, times and instructions at hand. Start and finish times are recorded against the right job, and delivery proof follows the assignment back to the office.')}</p><div className="chapter-links"><Link to={copy('/kororder-app', '#flode')} className="marketing-text-link">{copy('Se förarappen', 'Invite your drivers')}</Link><Link to={copy('/tidrapportering-transport', '#ekonomi')} className="marketing-text-link">{copy('Så fungerar tidrapporteringen', 'From time to invoice records')}</Link></div></div>{lang === 'sv' ? <ProductScreenshot view="driver" embedded /> : <RouteProductPreview lang={lang} />}</section>
          {lang === 'sv' && <section className="chapter" id="containrar"><div className="chapter-text"><StageName stage="plan">Containeruthyrning</StageName><h2>Se var varje container står.</h2><p>Föraren skannar en QR-kod och väljer Hämta eller Lämna hos kund. Kontoret ser kund, adress, projektnummer och hur länge containern har stått där. Hyran räknas per dygn och kommer med på fakturan. Ingen GPS på containern behövs.</p><div className="chapter-links"><Link to="/program-containeruthyrning" className="marketing-text-link">Se hur containrarna fungerar</Link></div></div><ProductScreenshot view="containers" embedded /></section>}
        </section>

        <section className="section" id="ekonomi"><div className="marketing-container">
          <div className="section-head"><StageName stage="bill">{copy('Fakturaunderlag', 'Invoice records')}</StageName><h2>{copy('Låt underlaget följa med jobbet.', 'Let the records follow the job.')}</h2><p>{copy('Samla kundreferens, tider, priser och tillägg på ett ställe. Stäm av det som behöver kontrolleras och ta fram fakturaunderlaget från de utförda uppdragen.', 'Keep the customer reference, time, price and extras together. Review what needs checking and prepare invoice records from completed jobs.')}</p></div>
          <FinanceProductPreview lang={lang} />
        </div></section>

        <section className="section" id="flode"><div className="marketing-container">
          <div className="section-head"><h2>{copy('En tydlig väg in. En enklare vardag.', 'A clear way in. An easier working day.')}</h2></div>
          <ol className="steps" aria-label={copy('Stegen för att komma igång', 'Steps to get started')}>{steps.map((step, index) => <li key={step.title}><b className="dots" aria-hidden="true">{index + 1}</b><h3>{step.title}</h3><p>{step.body}</p></li>)}</ol>
        </div></section>

        <section className="section" id="pris"><div className="marketing-container">
          <div className="section-head"><h2>{copy('Väx med fler förare. Behåll samma månadspris.', 'Grow your team. Keep the same monthly price.')}</h2></div>
          <div className="price"><div className="price-main"><p className="price-amount">{lang === 'en' && <span>SEK </span>}<b className="dots">{MONTHLY_FEE_SEK}</b><span>{copy(' kr/mån', '/month')}</span></p><p>{copy('exkl. moms, obegränsat antal förare', 'excl. VAT, unlimited drivers')}</p><p className="price-setup"><strong>{setup}</strong> {copy('i engångsavgift för setup och onboarding, exkl. moms.', 'one-time setup and onboarding fee, excl. VAT.')}</p><Link to="/register" className="marketing-button">{copy(`Prova gratis i ${TRIAL_DAYS} dagar`, `Try free for ${TRIAL_DAYS} days (in Swedish)`)}</Link><p className="price-note">{copy('Inget betalkort under provperioden. Ingen bindningstid.', 'No credit card during the trial. No lock-in.')}</p></div><div className="price-included"><h3>{copy('Det här ingår', 'Included')}</h3><ul>{[copy('Planering och körorder', 'Planning and job orders'), copy('Förarapp och tidrapportering', 'Driver app and time reporting'), copy('Fakturaunderlag och rapporter', 'Invoice records and reporting'), copy('Kundportal och bokningsförfrågningar', 'Customer portal and booking requests'), ...(lang === 'sv' ? ['Containrar med QR-kod och dygnshyra'] : []), copy('Support på svenska', 'Support in Swedish')].map(feature => <li key={feature}><Check size={18} aria-hidden="true" />{feature}</li>)}</ul><Link to={lang === 'sv' ? priceGuide : '#faq'} className="marketing-text-link">{copy('Se hela priset och räkneexempel', 'Read the FAQ')}</Link></div></div>
          {lang === 'sv' && <nav className="pills" aria-label="Jämför transportledningssystem">{comparisons.map(system => <Link key={system.path} to={system.path}>{system.name} eller Aurora?</Link>)}<Link to={buyerGuide}>Jämför alla fyra systemen</Link></nav>}
        </div></section>

        <section className="section" id="faq"><div className="marketing-container faq-grid"><div className="section-head"><h2>{copy('Några vanliga frågor.', 'A few common questions.')}</h2><Link to={copy('/kontakt', 'mailto:info@auroramedia.se')} className="marketing-text-link">{copy('Fråga oss om något annat', 'Ask us something else')}</Link></div><div className="faq">{t.faq.items.map(item => <details key={item.q}><summary>{item.q}</summary><p>{item.a}</p></details>)}<details onToggle={event => { if (event.currentTarget.open) setRoiOpen(true); }}><summary>{copy('Räkna på er tid', 'Estimate your time')}</summary><p>{t.roi.sub}</p><Suspense fallback={<p role="status">{copy('Laddar kalkylatorn…', 'Loading the calculator…')}</p>}>{roiOpen && <RoiCalculator t={t.roi} lang={lang} onCta={() => setDemoModalOpen(true)} />}</Suspense></details></div></div></section>

        <section className="section" id="kom-igang"><div className="marketing-container"><div className="invite"><h2>{copy('Börja med nästa uppdrag.', 'Start with your next assignment.')}</h2><p>{copy(`Prova Aurora Transport i ${TRIAL_DAYS} dagar, eller låt oss visa hur det kan fungera i just er verksamhet.`, `Try Aurora Transport for ${TRIAL_DAYS} days, or let us show you how it can work for your business.`)}</p><div className="invite-actions"><Link to="/register" className="marketing-button">{copy('Skapa konto', 'Create an account (in Swedish)')}</Link><Link to={demoPath} className="marketing-button marketing-button-outline">{copy('Boka demo', 'Book a demo')}</Link></div></div></div></section>

        <section className="section closing" id="om-aurora"><div className="marketing-container"><div className="section-head"><h2>{copy('Byggt i Sverige, för er arbetsdag.', 'Built in Sweden, for your working day.')}</h2><p>{copy('Aurora Transport utvecklas av Aurora Media AB. Vi bygger ett sammanhängande transportledningssystem för små åkerier, budföretag och transportbemanning.', 'Aurora Transport is developed by Aurora Media AB. We build a connected transport management system for small hauliers, courier businesses and transport staffing teams.')}</p><Link to={copy('/om-oss', '/en/book')} className="marketing-text-link">{copy('Lär känna Aurora', 'Meet us in a demo')}</Link></div></div></section>
      </main>
      <MarketingFooter lang={lang} />
      <Suspense fallback={<p role="status" className="modal-loading">{copy('Öppnar formuläret…', 'Opening the form…')}</p>}>{demoModalOpen && <DemoBookingModal open={demoModalOpen} onOpenChange={open => { setDemoModalOpen(open); if (!open && location.pathname === '/en/book') navigate('/en', { replace: true }); }} lang={lang} />}</Suspense>
    </div>
  );
}
