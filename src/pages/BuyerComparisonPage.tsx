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
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
          <Link className="font-semibold" to="/">Aurora Transport</Link>
          <Link className="text-sm font-semibold underline underline-offset-4" to="/boka-demo">Boka demo</Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-12 sm:py-20">
        <h1 className="max-w-3xl break-words text-4xl font-bold tracking-tight sm:text-5xl">Alternativ till {system.name} för mindre åkerier</h1>
        <section className="mt-12">
          <h2 className="text-2xl font-semibold">{system.name} eller Aurora Transport, vilket passar mitt åkeri?</h2>
          <p className="mt-4 max-w-3xl text-lg leading-8">{system.decision}</p>
          <TransportSystemTable systems={[aurora, system]} />
          <p className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {system.sources.map(source => <a key={source.href} className="underline underline-offset-4" href={source.href}>{source.label}</a>)}
          </p>
        </section>
        <section className="my-12 max-w-3xl">
          <h2 className="text-2xl font-semibold">Byt från {system.name} – checklista för åkeriet</h2>
          <ol className="mt-4 list-decimal space-y-3 pl-6 leading-7">
            {system.checklist.map(item => <li key={item}>{item}</li>)}
          </ol>
        </section>
        <nav className="flex flex-wrap gap-x-6 gap-y-3 border-t pt-6 font-medium underline underline-offset-4" aria-label="Pris och nästa steg">
          <Link to={priceGuide}>Se pris och räkneexempel</Link>
          <Link to={buyerGuide}>Jämför fyra transportledningssystem</Link>
          <Link to="/boka-demo">Boka en demo på 15 minuter</Link>
          <Link to="/register">Skapa konto</Link>
        </nav>
      </main>
    </div>
  );
}

export default function BuyerComparisonPage() {
  const { pathname } = useLocation();
  const system = comparisons.find(item => item.path === pathname.replace(/\/$/, ''));
  return system ? <Comparison system={system} /> : <NotFound />;
}
