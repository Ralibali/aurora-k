import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { MarketingFooter, MarketingHeader } from '@/components/MarketingChrome';
import { ProductScreenshot } from '@/components/ProductScreenshot';
import { usePageMeta } from '@/lib/use-page-meta';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { SUBSCRIPTION_PRICE } from '@/lib/transport-pricing';
import { priceGuide } from '@/content/buyer-comparisons';

const canonical = 'https://auroratransport.se/fortnox';
const steps = [
  ['Granska körningen', 'Öppna Fakturaunderlag. Kontrollera tider, kundreferens, pris och tillägg. Om en underskrift saknas ser du det under Att granska.'],
  ['Kontrollera kunden', 'Skapa ett fakturautkast i Aurora. Välj Fortnox under Fakturor och fyll i kundens befintliga Fortnox-nummer. Kontrollera namn och belopp innan du bekräftar.'],
  ['Öppna utkastet i Fortnox', 'Kontrollera fakturarader och avrundning i Fortnox. Du bestämmer när du vill bokföra och skicka fakturan. Om anslutningen bryts kan du välja Kontrollera tidigare export i Aurora.'],
];

export default function FortnoxPage() {
  usePageMeta({
    title: 'Från körorder till fakturautkast i Fortnox | Aurora Transport',
    description: 'Se hur åkeriet granskar körningar i Aurora Transport och exporterar ett fakturautkast till Fortnox. Läs vad som krävs för att ansluta.',
    canonical,
  });
  useBreadcrumbJsonLd([{ name: 'Hem', url: 'https://auroratransport.se/' }, { name: 'Fortnox', url: canonical }]);
  return (
    <div className="marketing-page">
      <MarketingHeader />
      <main id="main-content" className="bg-white text-[#302e2c]">
        <section className="relative isolate overflow-hidden bg-neutral-900 text-white">
          <img alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" src="/juice/finance-night-road.jpg" width="1536" height="1024" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/55 to-black/20" />
          <div className="mx-auto grid max-w-[1142px] items-end gap-10 px-6 pb-14 pt-28 sm:pt-48 lg:grid-cols-[2.4fr_1fr]">
            <div>
              <h1 className="text-[clamp(2rem,5vw,4.35rem)] font-medium leading-[1.06] tracking-[-0.05em]">Från körorder till<br />fakturautkast i Fortnox</h1>
              <p className="mt-6 max-w-xl text-lg leading-7">Samla körningar, priser och tillägg i Aurora Transport. När underlaget stämmer kan du föra över det till Fortnox för en sista kontroll.</p>
              <Link to="/boka-demo" className="mt-7 inline-flex items-center gap-3 rounded-full bg-white px-6 py-3 font-medium text-neutral-900">Boka demo <ArrowUpRight size={17} aria-hidden="true" /></Link>
            </div>
            <div>
              <a className="flex items-center justify-between border-b border-white/50 pb-3 font-medium" href="#steg">Så fungerar det <ArrowDown size={17} aria-hidden="true" /></a>
              <p className="mt-4 leading-6">Kopplingen kräver konfiguration. Fråga oss om tillgänglighet för ert företag innan ni börjar.</p>
            </div>
          </div>
        </section>
        <section id="steg" className="mx-auto max-w-[1142px] px-6 py-14 sm:py-20">
          <h2 className="mb-9 text-3xl font-medium tracking-tight sm:text-5xl">Tre steg från avslutat uppdrag</h2>
          <ol className="grid gap-8 md:grid-cols-3">
            {steps.map(([title, description], i) => <li key={title} className="border-t border-neutral-300 pt-5">
              <span className="text-sm text-neutral-600">0{i + 1}</span>
              <h3 className="my-3 text-xl font-medium">{title}</h3>
              <p className="leading-7 text-neutral-700">{description}</p>
            </li>)}
          </ol>
          <ProductScreenshot view="invoice" />
        </section>
        <section className="bg-[#f7f6f4]">
          <div className="mx-auto grid max-w-[1142px] gap-8 px-6 py-14 sm:py-20 md:grid-cols-2">
            <h2 className="text-3xl font-medium tracking-tight sm:text-5xl">Innan ni ansluter</h2>
            <div className="space-y-5 leading-7">
              <p>En företagsadministratör öppnar Inställningar och väljer Anslutningar. Om det står ”Väntar på konfiguration” behöver ni först kontakta Aurora. När kopplingen är tillgänglig kan administratören ansluta rätt Fortnox-bolag.</p>
              <p>Exporten gäller befintliga svenska kunder, fakturor i SEK och vanlig svensk moms. Hantera kreditfakturor, omvänd moms och utlandsfakturor separat i Fortnox.</p>
              <p>Aurora Transport kostar {SUBSCRIPTION_PRICE} Kontrollera vilka integrationsvillkor som gäller för ert Fortnox-abonnemang.</p>
              <div className="flex flex-wrap gap-5 font-medium underline underline-offset-4"><Link to="/kontakt">Fråga om anslutning</Link><Link to={priceGuide}>Se pris och räkneexempel</Link></div>
            </div>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
