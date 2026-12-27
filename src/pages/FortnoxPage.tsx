import { Link } from 'react-router-dom';
import { ArrowDown } from 'lucide-react';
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
      <main id="main-content" className="text-foreground">
        <section>
          <div className="mx-auto grid max-w-[1142px] items-end gap-10 px-6 pb-14 pt-16 sm:pt-24 lg:grid-cols-[2.4fr_1fr]">
            <div>
              <h1 className="text-[clamp(2rem,5vw,4.35rem)] font-bold leading-[1.04] tracking-[-0.035em]">Från körorder till<br />fakturautkast i Fortnox</h1>
              <p className="mt-6 max-w-xl text-lg leading-7">Samla körningar, priser och tillägg i Aurora Transport. När underlaget stämmer kan du föra över det till Fortnox för en sista kontroll.</p>
              <Link to="/boka-demo" className="marketing-button mt-7">Boka demo</Link>
            </div>
            <div>
              <a className="flex items-center justify-between border-b border-border pb-3 font-medium" href="#steg">Så fungerar det <ArrowDown size={17} aria-hidden="true" /></a>
              <p className="mt-4 leading-6">Kopplingen kräver konfiguration. Fråga oss om tillgänglighet för ert företag innan ni börjar.</p>
            </div>
          </div>
        </section>
        <section id="steg" className="mx-auto max-w-[1142px] px-6 py-14 sm:py-20">
          <h2 className="mb-9 text-3xl font-bold tracking-tight sm:text-5xl">Tre steg från avslutat uppdrag</h2>
          <ol className="grid gap-8 md:grid-cols-3">
            {steps.map(([title, description], i) => <li key={title} className="border-t border-border pt-5">
              <b className="dots text-5xl" aria-hidden="true">{i + 1}</b>
              <h3 className="my-3 text-xl font-medium">{title}</h3>
              <p className="leading-7 text-muted-foreground">{description}</p>
            </li>)}
          </ol>
          <ProductScreenshot view="invoice" />
        </section>
        <section>
          <div className="mx-auto grid max-w-[1142px] gap-8 px-6 py-14 sm:py-20 md:grid-cols-2">
            <h2 className="text-3xl font-bold tracking-tight sm:text-5xl">Innan ni ansluter</h2>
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
