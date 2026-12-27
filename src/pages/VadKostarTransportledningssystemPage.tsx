import { ProductScreenshot } from '@/components/ProductScreenshot';
import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';
import { Link } from 'react-router-dom';
import { CheckCircle2, HelpCircle, Truck, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatSek, MONTHLY_FEE_SEK, SETUP_FEE_SEK } from '@/lib/transport-pricing';
import { TRIAL_DAYS } from '@/lib/trial';
import { usePageMeta } from '@/lib/use-page-meta';

const monthlyPrice = formatSek(MONTHLY_FEE_SEK);
const setupPrice = formatSek(SETUP_FEE_SEK);
const annualFees = MONTHLY_FEE_SEK * 12;

const included = [
  'Uppdrag och dispatch',
  'Förare och mobil vy',
  'Digital tidrapportering',
  'Fakturaunderlag',
  'Rapporter och överblick',
  'Support på svenska',
  'Ingen bindningstid',
  'Obegränsat antal förare',
];

const costFactors = [
  {
    title: 'Antal användare och förare',
    text: 'Många system tar betalt per användare, förare eller administratör. För mindre åkerier och budfirmor kan det göra priset svårt att förutse när teamet växer. Aurora Transport har i stället ett fast månadspris, vilket gör det enklare att räkna på kostnaden.',
  },
  {
    title: 'Funktioner som ingår',
    text: 'Ett transportledningssystem kan innehålla allt från enkel uppdragshantering till ruttplanering, tidrapportering, fakturaunderlag och rapporter. När du jämför pris bör du inte bara titta på månadskostnaden, utan också på vad som faktiskt ingår.',
  },
  {
    title: 'Implementation och onboarding',
    text: 'Vissa system kräver långa projekt, konsulter och anpassningar. För många mindre transportföretag är det viktigare att komma igång snabbt. Aurora Transport har en tydlig setupkostnad för uppstart, konfiguration och onboarding.',
  },
];

const priceModels = [
  { title: 'Fast pris per företag', text: `Ni betalar lika mycket när ni får fler förare. Aurora Transport kostar ${monthlyPrice} per månad och ${setupPrice} i uppstart, exkl. moms.` },
  { title: 'Pris per användare', text: 'Räkna förare, trafikledare och administratörer var för sig. De kan behöva olika abonnemang.', href: '/coredination-alternativ', label: 'Räkneexempel för Coredination' },
  { title: 'Pris per stopp', text: 'En runda kan ha många stopp. Räkna på en lugn och en intensiv månad.', href: '/pindeliver-alternativ', label: 'Prisvillkor för pinDeliver' },
];

export default function VadKostarTransportledningssystemPage() {
  usePageMeta({
    title: 'Vad kostar ett transportledningssystem? Pris och exempel',
    description: `Aurora Transport kostar ${monthlyPrice}/mån för hela åkeriet och ${setupPrice} i startavgift, exkl. moms. Se vad som ingår och räkna på första årets kostnad.`,
    canonical: 'https://auroratransport.se/vad-kostar-transportledningssystem',
    ogImage: 'https://auroratransport.se/og-image.png',
  });

  return (
    <div className="marketing-page marketing-detail [overflow-wrap:anywhere]">
      <MarketingHeader />
      <main id="main-content">

      <section className="py-16 sm:py-24">
        <div className="marketing-container grid items-center gap-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Pris transportledningssystem</p>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-[54px] lg:text-[clamp(43px,4.1vw,52px)]">Vad kostar ett transportledningssystem?</h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">Aurora Transport kostar {monthlyPrice} per månad för hela åkeriet och {setupPrice} i engångsavgift för uppstart. Alla förare ingår. Priserna är exkl. moms.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="px-7"><Link to="/boka-demo">Boka demo</Link></Button>
              <Button asChild size="lg" variant="outline" className="bg-card px-7 font-bold"><Link to="/tidrapportering-transport">Läs om tidrapportering</Link></Button>
            </div>
          </div>

          <div className="overflow-hidden rounded-[24px] border border-border bg-card">
            <div className="bg-[image:var(--panel)] p-7">
              <p className="text-sm font-medium text-muted-foreground">Aurora Transport</p>
              <p className="mt-4 flex items-baseline gap-2.5"><b className="dots text-[104px]">{MONTHLY_FEE_SEK}</b><span className="text-xl font-semibold"> kr</span></p>
              <p className="mt-3 text-muted-foreground">per månad exkl. moms</p>
            </div>
            <div className="p-7">
              <div className="text-4xl font-bold tracking-tight text-foreground">{setupPrice}</div>
              <p className="mt-2 text-muted-foreground">engångsavgift exkl. moms för uppstart</p>
              <div className="mt-6 space-y-3">
                {included.slice(0, 5).map((item) => <div key={item} className="flex items-start gap-3 text-sm font-bold text-muted-foreground"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-info" />{item}</div>)}
              </div>
              <p className="mt-6 text-xs leading-5 text-muted-foreground">Moms tillkommer. Betalas månadsvis med kort och kan sägas upp till periodens slut. <Link to="/villkor" className="font-bold text-info underline underline-offset-2">Allmänna villkor</Link></p>
            </div>
          </div>
        </div>
      </section>
      <div className="marketing-container"><ProductScreenshot view="invoice" embedded /></div>


      <section className="py-16 sm:py-20">
        <div className="marketing-container">
          <h2 id="arskostnad" className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Vad kostar första året och åren därefter?</h2>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-muted-foreground">
            Som ny kund får du prova i {TRIAL_DAYS} dagar utan kostnad och utan betalkort. Om du startar en prenumeration betalar du månadsvis. Exemplet visar tolv betalda månader per år vid dagens pris.
          </p>
          <table aria-labelledby="arskostnad" className="mt-7 w-full max-w-3xl text-left text-sm sm:text-base">
            <thead className="border-b-2 border-border text-muted-foreground">
              <tr>
                <th scope="col" className="py-3 pr-3">Kostnad exkl. moms</th>
                <th scope="col" className="p-2 text-right">Första året</th>
                <th scope="col" className="py-3 pl-2 text-right">Följande år</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-muted-foreground">
              <tr>
                <th scope="row" className="py-3 pr-3 font-medium">Månadsavgift <span className="block text-sm">12 × {monthlyPrice}</span></th>
                <td className="whitespace-nowrap p-2 text-right">{formatSek(annualFees)}</td>
                <td className="whitespace-nowrap py-3 pl-2 text-right">{formatSek(annualFees)}</td>
              </tr>
              <tr>
                <th scope="row" className="py-3 pr-3 font-medium">Uppstart</th>
                <td className="whitespace-nowrap p-2 text-right">{setupPrice}</td>
                <td className="whitespace-nowrap py-3 pl-2 text-right">{formatSek(0)}</td>
              </tr>
            </tbody>
            <tfoot className="border-t-2 border-border font-bold">
              <tr>
                <th scope="row" className="py-3 pr-3">Totalt</th>
                <td className="whitespace-nowrap p-2 text-right">{formatSek(annualFees + SETUP_FEE_SEK)}</td>
                <td className="whitespace-nowrap py-3 pl-2 text-right">{formatSek(annualFees)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="marketing-container">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Tre sätt att ta betalt</h2>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-muted-foreground">System för åkerier har olika prismodeller. Räkna på samma månad i alla, med era egna förare och körningar.</p>
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            {priceModels.map(model => (
              <article key={model.title} className="rounded-[24px] border border-border bg-card p-7">
                <h3 className="text-xl font-bold tracking-tight text-foreground">{model.title}</h3>
                <p className="mt-3 leading-7 text-muted-foreground">{model.text}</p>
                {model.href && <Link to={model.href} className="mt-3 inline-block font-bold text-info underline underline-offset-2">{model.label}</Link>}
              </article>
            ))}
          </div>
          <h3 className="mt-10 text-2xl font-bold tracking-tight text-foreground">Be om svar i offerten</h3>
          <ul className="mt-4 list-disc space-y-2 pl-5 leading-7 text-muted-foreground">
            <li>Tillkommer en avgift per körorder, fordon eller användare?</li>
            <li>Ingår förarens app?</li>
            <li>Måste ni köpa support eller konsulthjälp?</li>
            <li>Vad kostar uppstart och uppgraderingar?</li>
            <li>Hur säger ni upp avtalet?</li>
          </ul>

          <h2 className="mt-16 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Vad påverkar kostnaden?</h2>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {costFactors.map((factor) => (
              <article key={factor.title} className="rounded-[24px] border border-border bg-card p-7">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--well)] text-[var(--plan-light)]"><HelpCircle className="h-6 w-6" /></div>
                <h3 className="mt-6 text-2xl font-bold tracking-tight text-foreground">{factor.title}</h3>
                <p className="mt-4 leading-7 text-muted-foreground">{factor.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="marketing-container">
          <div className="rounded-[24px] border border-border bg-[image:var(--panel)] p-8 sm:p-10">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--well)] text-[var(--plan-light)]"><Wallet className="h-6 w-6" /></span>
              <h2 className="text-3xl font-bold tracking-tight text-foreground">Vad ingår i Aurora Transport?</h2>
            </div>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">Aurora Transport är gjort för att ge mindre transportföretag ett prisvärt alternativ till tunga affärssystem. Du får ett transportledningssystem där uppdrag, förare, tidrapportering och fakturaunderlag hänger ihop. Det gör att du inte behöver köpa flera separata verktyg för att hantera planering, rapportering och underlag.</p>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {included.map((item) => <div key={item} className="flex items-start gap-3 rounded-2xl bg-card p-4 text-sm font-bold text-muted-foreground"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-info" />{item}</div>)}
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">Hur ser arbetet ut för trafikledaren och föraren?</h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">Boka en demo på 15 minuter för att se hur ett uppdrag blir ett fakturaunderlag. I guiden om körorder kan du också läsa hur föraren tar emot uppdraget och kvitterar leveransen i mobilen.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="px-7"><Link to="/boka-demo">Boka demo</Link></Button>
            <Button asChild size="lg" variant="outline" className="px-7"><Link to="/kororder-app">Så fungerar körordern</Link></Button>
          </div>
        </div>
      </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
