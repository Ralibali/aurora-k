import { ProductScreenshot } from '@/components/ProductScreenshot';
import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';
import { Link, useLocation } from 'react-router-dom';
import { aurora, buyerGuide, comparisons, priceGuide } from '@/content/buyer-comparisons';
import { TransportSystemTable } from '@/components/TransportSystemTable';
import { usePageMeta } from '@/lib/use-page-meta';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import type { BuyerComparison } from '@/content/buyer-comparisons';
import NotFound from './NotFound';

function Comparison({ system }: { system: BuyerComparison }) {
  const canonical = 'https://auroratransport.se' + system.path;
  usePageMeta({ title: system.title, description: system.description, canonical });
  useBreadcrumbJsonLd([{ name: 'Hem', url: 'https://auroratransport.se/' }, { name: system.name + '-alternativ', url: canonical }]);
  return (
    <div className="marketing-page marketing-detail">
      <MarketingHeader />
      <main id="main-content" className="mx-auto max-w-5xl px-5 py-12 sm:py-20">
        <h1 className="max-w-3xl break-words text-4xl font-bold tracking-tight sm:text-5xl">Alternativ till {system.name} för mindre åkerier</h1>
        <section className="mt-12">
          <h2 className="text-2xl font-semibold">{system.name === 'Alystra' ? 'Vilket system passar efter Alystra för mitt åkeri?' : `${system.name} eller Aurora Transport, vilket passar mitt åkeri?`}</h2>
          <p className="mt-4 max-w-3xl text-lg leading-8">{system.decision}</p>
          <TransportSystemTable systems={[aurora, system]} />
          <p className="mt-4 text-sm text-muted-foreground">Aurora Media AB har gjort jämförelsen. Källorna kontrollerades <time dateTime="2026-12-15">15 december 2026</time>.</p>
          <p className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {system.sources.map(source => <a key={source.href} className="underline underline-offset-4" href={source.href}>{source.label}</a>)}
          </p>
        </section>
      <ProductScreenshot view="calendar" />

        <section className="my-12 max-w-3xl">
          <h2 className="text-2xl font-semibold">Byt från {system.name} – checklista för åkeriet</h2>
          <ol className="mt-4 list-decimal space-y-3 pl-6 leading-7">
            {system.checklist.map(item => <li key={item}>{item}</li>)}
          </ol>
        </section>
        <section className="my-12 max-w-3xl">
          <h2 className="text-2xl font-semibold">{system.name === 'Alystra' ? 'Prova en körorder i det nya systemet' : 'Prova samma körorder i båda systemen'}</h2>
          <p className="mt-4 leading-7">Använd exempeluppdraget nedan vid demon. Då kan föraren och transportledaren tillsammans se vad som följer med från tilldelning till fakturaunderlag.</p>
          <ol className="mt-4 list-decimal space-y-3 pl-6 leading-7">
            <li><strong>Tilldela körningen.</strong> Skapa en hämtning i Linköping med leverans i Norrköping. Ange kundreferens DEMO-42 och ett avtalat fast pris på 1 800 kr exkl. moms.</li>
            <li><strong>Rapportera tiden.</strong> Låt föraren öppna uppdraget, registrera 08.00–10.15 och anteckna 15 minuters väntan vid lastningen.</li>
            <li><strong>Stäm av på kontoret.</strong> Leta upp samma kundreferens och kontrollera att tidrapporten visar 2 timmar och 15 minuter. I det här exemplet ingår väntan i fastpriset. Fakturaunderlaget ska därför visa 1 800 kr exkl. moms.</li>
          </ol>
          <Link className="mt-4 inline-block font-medium underline underline-offset-4" to="/tidrapportering-transport">Se förarens tre steg med skärmbilder från appen</Link>
        </section>
        <nav className="flex flex-wrap gap-x-6 gap-y-3 border-t pt-6 font-medium underline underline-offset-4" aria-label="Pris och nästa steg">
          <Link to={priceGuide}>Se pris och räkneexempel</Link>
          <Link to={buyerGuide}>Jämför fyra transportledningssystem</Link>
          <Link to="/boka-demo">Boka en demo på 15 minuter</Link>
          <Link to="/register">Skapa konto</Link>
        </nav>
      </main>
      <MarketingFooter />
    </div>
  );
}

export default function BuyerComparisonPage() {
  const { pathname } = useLocation();
  const system = comparisons.find(item => item.path === pathname.replace(/\/$/, ''));
  return system ? <Comparison system={system} /> : <NotFound />;
}
