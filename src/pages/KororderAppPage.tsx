import { ProductScreenshot } from '@/components/ProductScreenshot';
import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';
import { Link } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Truck, CircleCheck as CheckCircle2, Smartphone, MapPin, Signature, Camera, Clock, WifiOff } from 'lucide-react';
import { MarketingFaq } from '@/components/MarketingFaq';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { usePageMeta } from '@/lib/use-page-meta';
import { LeadFormModal } from '@/components/LeadFormModal';
import { track } from '@/lib/track';
import { formatSek, MONTHLY_FEE_SEK, SETUP_FEE_SEK } from '@/lib/transport-pricing';

const exampleOrder = [
  ['Order och kundens referens', 'Order 1042, projekt 7715'],
  ['Hämtning', 'Terminalgatan 4, Norrköping. Tisdag 07.00'],
  ['Lämning', 'Verkstadsgatan 12, Linköping. Senast 10.00'],
  ['Kontakt på plats', 'Kim, 070-174 06 05'],
  ['Gods', '6 pallar, 3 200 kg'],
  ['Fordon', 'Lastbil med bakgavellyft'],
  ['Instruktion', 'Ring 20 minuter före ankomst'],
  ['Kvittens', 'Mottagarens namn och signatur'],
];

const faqs = [
  { q: 'Vad är skillnaden mellan körorder, följesedel och fraktsedel?', a: 'Körordern säger vad föraren ska göra. Följesedeln beskriver godset som levereras. Fraktsedeln hör till avtalet om själva transporten.' },
  { q: 'Måste föraren ladda ner en app?', a: 'Nej, det fungerar direkt i mobilens webbläsare som en PWA. Föraren kan lägga den på hemskärmen som en vanlig app.' },
  { q: 'Vad händer om föraren saknar täckning?', a: 'Appen sparar signaturer, foton och status lokalt och synkar automatiskt när uppkoppling finns igen.' },
  { q: 'Vad kostar körorderappen?', a: `Den ingår i Aurora Transport: ${formatSek(MONTHLY_FEE_SEK)} per månad för hela bolaget och ${formatSek(SETUP_FEE_SEK)} i engångsavgift för uppstart, exklusive moms. Ingen bindningstid. Boka en demo så visar vi hur den fungerar.` },
];

export default function KororderAppPage() {
  const [open, setOpen] = useState(false);
  const openLead = (src: string) => { track('cta_click', { cta: 'book_demo', source: src, page: 'kororder-app' }); setOpen(true); };

  usePageMeta({
    title: 'Digital körorder i mobilen för åkerier | Aurora Transport',
    description: 'En körorder säger vad som ska hämtas, var det ska lämnas och när. Se vad den ska innehålla, ett exempel och hur föraren får den i mobilen.',
    canonical: 'https://auroratransport.se/kororder-app',
  });
  useBreadcrumbJsonLd(useMemo(() => [
    { name: 'Hem', url: 'https://auroratransport.se/' },
    { name: 'Digital körorder', url: 'https://auroratransport.se/kororder-app' },
  ], []));

  const features = [
    { icon: Smartphone, title: 'Uppdraget i mobilen', text: 'Föraren ser dagens uppdrag med adress, kontaktperson och instruktioner — inga utskrifter eller sms-trådar.' },
    { icon: MapPin, title: 'Positionsdelning', text: 'När föraren delar sin plats under pågående uppdrag kan kontoret se den senast delade positionen.' },
    { icon: Signature, title: 'Signatur på plats', text: 'Mottagaren signerar direkt på skärmen. Kvittensen sparas på uppdraget.' },
    { icon: Camera, title: 'Foto vid leverans', text: 'Dokumentera gods, skador och leveransplats med bilder kopplade till uppdraget.' },
    { icon: Clock, title: 'Tidrapport per körning', text: 'Kontoret granskar förarens tider, OB och traktamente innan underlaget används till lön.' },
    { icon: WifiOff, title: 'Funkar offline', text: 'Signera, fota och bekräfta utan täckning. Allt synkar när föraren är online igen.' },
  ];

  return (
    <div className="marketing-page marketing-detail">
      <MarketingHeader onBookDemo={() => openLead('header')} />
      <main id="main-content">

      <div className="marketing-container feature-lead">
      <section className="pt-16 pb-12 md:pt-24">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary px-3 py-1 text-xs font-medium">Ingår i Aurora Transport</div>
          <h1 className="mt-5 text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1]">
            Digital körorder i förarens mobil
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-2xl">
            En körorder är förarens arbetsorder. Den säger vad som ska hämtas, var det ska lämnas, hos vem och när. I Aurora Transport får föraren den i mobilen och sparar starttid, sluttid, foto och signatur på samma order.
          </p>
          <p className="mt-3 text-base text-muted-foreground max-w-2xl">
            Letar du efter en app för tidrapport?{' '}
            <Link to="/tidrapportering-transport" className="font-medium text-primary underline underline-offset-4">Se hur tidrapportering för transport fungerar</Link>.
          </p>
          <p className="mt-4 text-sm text-muted-foreground max-w-2xl">
            Körorderappen ingår i Aurora Transport för {formatSek(MONTHLY_FEE_SEK)} per månad för hela bolaget, med {formatSek(SETUP_FEE_SEK)} i engångsavgift för uppstart. Priserna är exkl. moms.{' '}
            <Link to="/vad-kostar-transportledningssystem" className="font-medium text-primary underline underline-offset-4">Se vad som ingår och första årets kostnad</Link>.
          </p>
          <div className="mt-7 flex flex-col sm:flex-row gap-3">
            <Button size="lg" onClick={() => openLead('hero')} className="h-12 px-6">Boka 15 min demo</Button>
            <Button size="lg" variant="outline" asChild className="h-12 px-6"><Link to="/">Se hela produkten</Link></Button>
          </div>
          <ul className="mt-7 grid grid-cols-2 gap-y-2 gap-x-6 text-sm text-muted-foreground max-w-lg">
            {['Uppdrag & signatur i appen', 'GPS och tidrapporter', 'Funkar offline', `Ingår i ${formatSek(MONTHLY_FEE_SEK)}/mån`].map(t => (
              <li key={t} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" />{t}</li>
            ))}
          </ul>
        </div>
      </section>
      <section className="pb-14">
        <div className="max-w-3xl">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Vad ska stå på en körorder?</h2>
          <p className="mt-4 text-muted-foreground">Föraren ska kunna köra utan att ringa kontoret. Då behöver ordern svara på de här frågorna.</p>
          <table className="mt-5 w-full text-left text-sm sm:text-base [&_td]:py-3 [&_td]:align-top [&_th]:py-3 [&_th]:pr-4 [&_th]:align-top [&_tr]:border-b">
            <caption className="pb-1 text-left font-semibold">Exempel på en körorder</caption>
            <thead><tr><th scope="col">Uppgift</th><th scope="col">Exempel</th></tr></thead>
            <tbody>{exampleOrder.map(([field, example]) => <tr key={field}><th scope="row" className="font-medium">{field}</th><td>{example}</td></tr>)}</tbody>
          </table>
          <p className="mt-3 text-sm text-muted-foreground">Exemplet är påhittat. Saknas en uppgift? Så <Link to="/blogg/orderunderlag-infor-transportplanering" className="font-medium text-primary underline underline-offset-4">samlar ni orderunderlaget</Link> innan körningen planeras.</p>
          <p className="mt-3 text-muted-foreground">Kunden kan också vilja ha en <Link to="/fraktsedel-mall" className="font-medium text-primary underline underline-offset-4">fraktsedel</Link> eller en <Link to="/foljesedel-mall" className="font-medium text-primary underline underline-offset-4">följesedel</Link>. Vi har gratis mallar för båda. Själva dagen lägger ni upp i <Link to="/transportplanering" className="font-medium text-primary underline underline-offset-4">transportplaneringen</Link>.</p>
        </div>
      </section>
      <ProductScreenshot view="driver" embedded />
      </div>

      <section className="bg-card border-y border-border py-16">
        <div className="marketing-container">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Vad ser föraren och kontoret på en körorder?</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {features.map((f, i) => (
              <div key={f.title}
                className="rounded-[24px] border border-border bg-background p-6">
                <f.icon className="h-6 w-6 text-primary" />
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="marketing-container py-16">
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight max-w-2xl">Vanliga frågor om digital körorder</h2>
        <div className="mt-8 max-w-3xl"><MarketingFaq items={faqs} /></div>
      </section>

      <section className="bg-sidebar text-sidebar-foreground py-16">
        <div className="marketing-container text-center max-w-2xl">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Släng papperskörordrarna idag</h2>
          <p className="mt-4 text-sidebar-foreground/80">Vi visar hur era förare får allt i mobilen — på 15 minuter.</p>
          <Button size="lg" onClick={() => openLead('final')} className="mt-7 h-12 px-8">
            Boka 15 min demo
          </Button>
        </div>
      </section>

      <LeadFormModal open={open} onOpenChange={setOpen} />
      </main>
      <MarketingFooter />
    </div>
  );
}
