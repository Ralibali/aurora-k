import { ProductScreenshot } from '@/components/ProductScreenshot';
import { MarketingOffer } from '@/components/MarketingOffer';
import { SUBSCRIPTION_PRICE } from '@/lib/transport-pricing';
import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';
import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Truck, Zap, Clock, Users, MapPin, Smartphone, FileText, MessageSquare, FileSpreadsheet, Phone } from 'lucide-react';
import { MarketingFaq } from '@/components/MarketingFaq';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { usePageMeta } from '@/lib/use-page-meta';

export default function TransportledningssystemPage() {
  usePageMeta({
    title: 'Transportledningssystem (TMS): vad det är och kostar',
    description: 'Se vad ett transportledningssystem gör från bokning till faktura, vad ett litet åkeri behöver och hur fyra prismodeller skiljer sig åt.',
    canonical: 'https://auroratransport.se/transportledningssystem',
  });

  useBreadcrumbJsonLd(useMemo(() => [
    { name: 'Hem', url: 'https://auroratransport.se/' },
    { name: 'Transportledningssystem', url: 'https://auroratransport.se/transportledningssystem' },
  ], []));

  return (
    <div className="marketing-page marketing-detail">
      <Navbar />
      <main id="main-content">
      <Hero />

      <ProductScreenshot view="calendar" />
      <NeedsSection />
      <FlowSection />
      <PriceModels />
      <FeaturesGrid />
      <ComparisonTable />
      <FaqSection />
      <FinalCta />
      </main>
      <Footer />
    </div>
  );
}

function Navbar() { return <MarketingHeader />; }

function Hero() {
  return (
    <section className="pt-20 pb-20 bg-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
        <span className="inline-flex px-4 py-1.5 rounded-full bg-primary/10 text-sm font-medium text-primary mb-6">
          Enkelt · Svenskt · Fast pris
        </span>
        <h1 className="text-4xl sm:text-5xl font-bold text-foreground leading-tight mb-6">
          Vad är ett transportledningssystem, och vad kostar det?
        </h1>
        <p className="text-xl text-muted-foreground leading-relaxed mb-8 max-w-2xl mx-auto">
          Ett transportledningssystem (TMS) samlar planering, körorder, tider och fakturaunderlag på ett ställe. Trafikledaren ser vad som ska köras och vem som kör. Föraren ser sina uppdrag i mobilen.
        </p>
        <MarketingOffer />
        <div>
          <Button size="lg" asChild className="px-8 py-6 text-base font-semibold">
            <Link to="/boka-demo">Boka genomgång</Link>
          </Button>
        </div>
        <div className="flex justify-center flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground mt-8">
          <span>✓ Ingen bindningstid</span>
          <span>✓ Hjälp med onboarding</span>
          <span>✓ Support på svenska</span>
        </div>
      </div>
    </section>
  );
}

function NeedsSection() {
  const mistakes = [
    ['Välja den längsta funktionslistan', 'Varje funktion ni inte använder är en knapp till att lära sig.'],
    ['Glömma föraren', 'Föraren arbetar i bilen. Prova appen med en riktig körning innan ni bestämmer er.'],
    ['Jämföra bara månadspriset', 'Räkna med startavgift, extra förare under högsäsong och licenser för kontoret.'],
  ];
  return (
    <section className="py-20 bg-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 leading-relaxed">
        <h2 className="text-3xl font-bold text-foreground">Vad behöver ett litet åkeri?</h2>
        <p className="mt-4 text-muted-foreground">På ett litet åkeri kan samma person planera körningarna, svara kunden och förbereda fakturan. Börja med det som måste fungera under ett arbetspass:</p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-muted-foreground">
          <li>en vy över alla körorder som pågår</li>
          <li>ett enkelt sätt att ge en körning till en förare</li>
          <li>körordern i förarens egen telefon</li>
          <li>tider och leveransbevis som följer med till fakturan</li>
          <li>ett pris ni kan räkna ut i förväg.</li>
        </ul>
        <p className="mt-4 text-muted-foreground">Prova med en vanlig dag: kunden ändrar lossningstiden. Hur får föraren veta det, och syns ändringen på fakturaunderlaget?</p>
        <h2 className="mt-12 text-3xl font-bold text-foreground">Tre misstag att undvika</h2>
        <ol className="mt-4 list-decimal space-y-3 pl-5 text-muted-foreground">
          {mistakes.map(([title, text]) => <li key={title}><strong className="text-foreground">{title}.</strong> {text}</li>)}
        </ol>
        <p className="mt-6 text-muted-foreground">
          <Link className="underline" to="/blogg/basta-transportledningssystemet-for-sma-akerier-2026">Jämför fyra system för små åkerier</Link>,{' '}
          <Link className="underline" to="/vad-kostar-transportledningssystem">räkna på vad ett system kostar</Link> eller läs{' '}
          <Link className="underline" to="/blogg/skillnad-tms-dispatch-system">skillnaden mellan TMS och dispatchsystem</Link>.
        </p>
      </div>
    </section>
  );
}

const flow = [
  ['Bokning', 'Kunden ringer, mejlar eller skickar en förfrågan. Kontoret lägger in adresser, tider, gods och referens en gång.'],
  ['Planering', 'Trafikledaren väljer förare och fordon. Uppdrag utan förare syns i kalendern.'],
  ['Körning', 'Föraren öppnar körordern i mobilen och registrerar start och stopp. Kontoret ser status.'],
  ['Leverans', 'Mottagaren skriver under på skärmen. Foto och kommentar sparas på uppdraget.'],
  ['Uppföljning', 'Kontoret granskar tid, pris och tillägg. Underlaget går vidare till lön och faktura.'],
];

function FlowSection() {
  return (
    <section className="py-20 bg-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 leading-relaxed text-muted-foreground">
        <h2 className="text-3xl font-bold text-foreground">Vad gör ett TMS från bokning till faktura?</h2>
        <ol className="mt-6">
          {flow.map(([step, text], index) => (
            <li key={step} className="border-t border-border py-4 sm:grid sm:grid-cols-[10rem_1fr] sm:gap-4">
              <strong className="text-foreground">{index + 1}. {step}</strong>
              <span className="block">{text}</span>
            </li>
          ))}
        </ol>
        <p className="mt-6">Så fungerar det i Aurora. Läs mer om <Link className="underline" to="/transportplanering">planeringen</Link>, <Link className="underline" to="/kororder-app">körordern i mobilen</Link> och <Link className="underline" to="/tidrapportering-transport">förarens tidrapport</Link>.</p>
      </div>
    </section>
  );
}

const priceModels = [
  { model: 'Per användare', example: 'Coredination: 290, 375 eller 519 kr per användare och månad', source: 'https://www.coredination.com/priser/', effect: 'Kostnaden stiger när ni tar in fler förare.' },
  { model: 'Per stopp', example: 'pinDeliver: 5 kr per stopp före volymrabatt', source: 'https://pindeliver.com/pris/', effect: 'Kostnaden följer antalet leveranser. Räkna på en hög vecka.' },
  { model: 'Per nivå', example: 'Hogia Moveit: från 325 kr/mån, offert per nivå', source: 'https://www.hogia.se/produkter/hogia-moveit', effect: 'Kontrollera hur många kontorsanvändare och chaufförer nivån rymmer.' },
  { model: 'Per företag', example: `Aurora Transport: ${SUBSCRIPTION_PRICE}`, source: null, effect: 'Samma pris oavsett antal förare. Med en eller två användare kan ett pris per användare bli lägre.' },
];

function PriceModels() {
  return (
    <section className="py-20 bg-muted" id="pris">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <h2 className="text-3xl sm:text-4xl font-bold text-foreground">Vad kostar ett transportledningssystem?</h2>
        <p className="mt-4 max-w-3xl leading-relaxed text-muted-foreground">Det beror på vad ni betalar för. Jämför samma antal förare, stopp och månader, och ta med startavgift och support.</p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {priceModels.map(({ model, example, source, effect }) => (
            <div key={model} className="rounded-[24px] border border-border bg-background p-6">
              <h3 className="text-lg font-semibold text-foreground">{model}</h3>
              <p className="mt-3 leading-relaxed text-foreground">{source ? <a className="underline underline-offset-4" href={source}>{example}</a> : example}</p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{effect}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 max-w-3xl leading-relaxed text-muted-foreground">Leverantörernas priser är hämtade från deras egna sidor den 15 december 2026. <Link className="underline" to="/vad-kostar-transportledningssystem">Se ett räkneexempel för första året</Link>.</p>
      </div>
    </section>
  );
}

function FeaturesGrid() {
  const features = [
    { icon: Zap, title: 'Jobbdispatch i realtid', desc: 'Tilldela körningen och låt föraren se den i mobilens uppdragslista.' },
    { icon: Clock, title: 'Tidrapport per uppdrag', desc: 'Föraren registrerar start och stopp. Kontoret granskar timmarna.' },
    { icon: Users, title: 'Obegränsat antal förare', desc: 'Lägg till hela teamet. Ingen extra kostnad oavsett storlek.' },
    { icon: MapPin, title: 'GPS-spårning', desc: 'Se den senast delade positionen när föraren delar sin plats under pågående uppdrag.' },
    { icon: Smartphone, title: 'Mobilapp utan installation', desc: 'PWA — fungerar direkt i webbläsaren. Inga app-installationer.' },
    { icon: FileText, title: 'CSV-export', desc: 'Exportera tidrapporter och faktureringsunderlag med ett klick.' },
  ];
  return (
    <section className="py-20 bg-muted">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <h2 className="text-3xl sm:text-4xl font-bold text-foreground text-center mb-14">
          Allt ett transportföretag behöver.
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <div key={f.title} className="bg-background rounded-[24px] border border-border p-6 hover:shadow-md transition-shadow">
              <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <f.icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ComparisonTable() {
  const rows = [
    ['Planering', 'Uppdrag och förare i en gemensam kalender.', 'Vem håller schemat uppdaterat när kunden ändrar tiden?'],
    ['Körorder', 'Föraren ser adress, tid och instruktioner i mobilen.', 'Hur får föraren veta att ni har flyttat en körning?'],
    ['Tidrapportering', 'Föraren rapporterar tider på uppdraget.', 'Hur kopplar ni ihop förarens timmar med kundens referens?'],
    ['Fakturaunderlag', 'Kontoret granskar tider, priser och tillägg.', 'Hur hittar ni uppdrag som saknar pris eller leveransbevis?'],
  ];

  return (
    <section className="py-20 bg-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <h2 className="text-3xl sm:text-4xl font-bold text-foreground text-center mb-8">
          Jämför med era rutiner i dag
        </h2>
        <div className="overflow-x-auto rounded-xl border border-border" role="region" aria-label="Jämförelse av arbetssätt" tabIndex={0}>
          <table className="w-full text-left text-sm leading-6">
            <thead className="bg-muted">
              <tr>
                <th scope="col" className="p-4">Arbetsmoment</th>
                <th scope="col" className="p-4 min-w-44">Aurora Transport</th>
                <th scope="col" className="p-4 min-w-44">Frågor för ert åkeri</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([stage, feature, question]) => (
                <tr key={stage} className="border-t border-border align-top">
                  <th scope="row" className="p-4 font-medium">{stage}</th>
                  <td className="p-4">{feature}</td>
                  <td className="p-4">{question}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">
          <Link className="underline" to="/coredination-alternativ">Jämför med Coredination</Link> eller{' '}
          <Link className="underline" to="/vad-kostar-transportledningssystem">se kostnaden för första året</Link>.
        </p>
      </div>
    </section>
  );
}

function FaqSection() {
  const faqs = [
    { q: 'Passar det för mitt lilla åkeri?', a: 'Ja. Aurora Transport är byggt för små och medelstora transport- och bemanningsföretag. Fast pris oavsett storlek.' },
    { q: 'Vad skiljer er från Coredination?', a: 'Coredination har abonnemang per användare. Hos Aurora ingår alla förare i månadspriset per företag, och en startavgift tillkommer.' },
    { q: 'Behöver mina förare ladda ner en app?', a: 'Nej. Aurora Transport är en PWA som fungerar direkt i mobilens webbläsare utan installation.' },
    { q: 'Kan jag testa innan jag bestämmer mig?', a: 'Ja, i 14 dagar utan betalkort. Kontot pausas om du inte startar en prenumeration.' },
  ];
  return (
    <section className="py-20 bg-muted">
      <div className="max-w-2xl mx-auto px-4 sm:px-6">
        <h2 className="text-3xl sm:text-4xl font-bold text-foreground text-center mb-12">
          Vanliga frågor
        </h2>
        <MarketingFaq items={faqs} />
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
        <h2 className="text-3xl sm:text-4xl font-bold mb-4">
          Redo att digitalisera din transportplanering?
        </h2>
        <p className="text-muted-foreground mb-8">
          {SUBSCRIPTION_PRICE} Obegränsat antal förare och ingen bindningstid.
        </p>
        <div>
          <Button size="lg" asChild className="px-10 py-6 text-base font-semibold">
            <Link to="/register">Skapa ditt konto nu</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

function Footer() { return <MarketingFooter />; }
