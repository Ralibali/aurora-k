import { SUBSCRIPTION_PRICE } from '@/lib/transport-pricing';
import { MarketingOffer } from '@/components/MarketingOffer';
import { ProductScreenshot } from '@/components/ProductScreenshot';
import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';
import { Link } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Truck, ArrowRight, CircleCheck as CheckCircle2, Clock, Users, Route, Bell, FileText, Wallet } from 'lucide-react';
import { motion } from 'framer-motion';
import { MarketingFaq } from '@/components/MarketingFaq';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { usePageMeta } from '@/lib/use-page-meta';
import { LeadFormModal } from '@/components/LeadFormModal';
import { track } from '@/lib/track';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.06, duration: 0.5, ease: 'easeOut' as const } }),
};

const guideLink = 'font-medium text-primary underline underline-offset-4';

const faqs = [
  { q: 'När räcker det med ett kalkylark?', a: 'När en person planerar få körningar och förarna sällan får ändringar. Byt när två personer behöver ändra samtidigt, eller när ni skriver in samma tider en gång till för lön och faktura.' },
  { q: 'Kan vi importera befintliga uppdrag?', a: 'Kontakta oss med uppgift om hur era kunder och uppdrag är sparade så går vi igenom vilka uppgifter ni kan importera.' },
  { q: 'Hur snabbt kan vi komma igång?', a: 'Med självbetjäningen kan du vara igång samma dag. Registrera företaget och bjud in dina förare.' },
  { q: 'Vad krävs av förarna?', a: 'Föraren loggar in med sitt konto i mobilens webbläsare. Webbappen kan läggas till på hemskärmen.' },
  { q: 'Funkar det för bemanningsbolag?', a: 'Ja, ni kan hantera flera kunder, separata prislistor och fakturaunderlag per kund.' },
];

export default function TransportplaneringPage() {
  const [open, setOpen] = useState(false);
  const openLead = (src: string) => { track('cta_click', { cta: 'book_demo', source: src, page: 'transportplanering' }); setOpen(true); };

  usePageMeta({
    title: 'Transportplanering för åkerier: system och arbetssätt',
    description: `Så planerar ni dagens körningar steg för steg, och så fungerar planeringen i Aurora Transport. ${SUBSCRIPTION_PRICE}`,
    canonical: 'https://auroratransport.se/transportplanering',
  });
  useBreadcrumbJsonLd(useMemo(() => [
    { name: 'Hem', url: 'https://auroratransport.se/' },
    { name: 'Transportplanering', url: 'https://auroratransport.se/transportplanering' },
  ], []));

  const features = [
    { icon: Route, title: 'Dra & släpp-planering', text: 'Tilldela uppdrag till rätt förare på sekunder. Se hela dagen på en skärm.' },
    { icon: Users, title: 'Förarstatus i realtid', text: 'Se vem som är ledig, på uppdrag eller offline — direkt i vyn.' },
    { icon: Bell, title: 'Körorder i mobilen', text: 'Föraren hittar adress, tid och instruktioner i sin uppdragslista.' },
    { icon: Clock, title: 'Tidrapport per uppdrag', text: 'Föraren rapporterar tiderna. Ni granskar underlaget inför lön och fakturering.' },
    { icon: FileText, title: 'Digital följesedel', text: 'Signatur, foton och anteckningar direkt på uppdraget.' },
    { icon: Wallet, title: 'Fakturaunderlag', text: 'Stäm av tider, priser och tillägg för slutförda uppdrag.' },
  ];

  return (
    <div className="marketing-page marketing-detail">
      <MarketingHeader onBookDemo={() => openLead('header')} />
      <main id="main-content">

      <section className="container mx-auto px-4 pt-16 pb-12 md:pt-24">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary px-3 py-1 text-xs font-medium">För åkerier, bud & bemanning</div>
          <h1 className="mt-5 text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1] [hyphens:auto]">
            Transportplanering för åkerier
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-2xl">
            Transportplanering är att bestämma vilken förare och vilket fordon som tar varje körning, i vilken ordning och när. I Aurora Transport fördelar ni körningarna i kalendern och ser vilka som pågår.
          </p>
          <MarketingOffer />
          <div className="mt-7 flex flex-col sm:flex-row gap-3">
            <Button size="lg" onClick={() => openLead('hero')} className="h-12 px-6">Boka 15 min demo <ArrowRight className="ml-1 h-4 w-4" /></Button>
            <Button size="lg" variant="outline" asChild className="h-12 px-6"><Link to="/">Se hela produkten</Link></Button>
          </div>
          <ul className="mt-7 grid grid-cols-2 gap-y-2 gap-x-6 text-sm text-muted-foreground max-w-lg">
            {['Alla förare ingår', 'Ingen bindningstid', 'Support på svenska', 'Förarapp i webbläsaren'].map(t => (
              <li key={t} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" />{t}</li>
            ))}
          </ul>
        </div>
      </section>
      <ProductScreenshot view="calendar" />

      <section className="container mx-auto px-4 py-14">
        <div className="max-w-3xl">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Så planerar ni en dag, steg för steg</h2>
          <ol className="mt-5 list-decimal space-y-3 pl-5 text-muted-foreground">
            <li><strong className="text-foreground">Samla dagens order.</strong> Varje order behöver adresser, tider, gods och kontakt. <Link className={guideLink} to="/blogg/orderunderlag-infor-transportplanering">Se vad orderunderlaget ska innehålla</Link>.</li>
            <li><strong className="text-foreground">Lägg in körningar med fast tid först.</strong> Fyll sedan på med dem som går att flytta.</li>
            <li><strong className="text-foreground">Välj förare och fordon.</strong> Kontrollera vikt, mått, behörighet och förarens arbetstid.</li>
            <li><strong className="text-foreground">Lämna tid mellan körningarna.</strong> Räkna med lastning, lossning, rast och väntan.</li>
            <li><strong className="text-foreground">Skicka körordern till föraren.</strong> Ändras något ska föraren se den nya uppgiften på <Link className={guideLink} to="/kororder-app">samma körorder</Link>.</li>
            <li><strong className="text-foreground">Följ upp under dagen.</strong> Bestäm vem som ringer kunden om något går fel. <Link className={guideLink} to="/blogg/planera-om-korningar-vid-fordonsstopp">Så planerar ni om när en lastbil går sönder</Link>.</li>
          </ol>
          <p className="mt-5 text-muted-foreground">Byter ni trafikledare under dagen? Använd <Link className={guideLink} to="/blogg/overlamning-transportledning-checklista">checklistan för överlämning</Link>.</p>
        </div>
      </section>


      <section className="bg-card border-y border-border py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Det här ingår i transportplaneringen</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {features.map((f, i) => (
              <motion.div key={f.title} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={i}
                className="rounded-xl border border-border bg-background p-6">
                <f.icon className="h-6 w-6 text-primary" />
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-16">
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight max-w-2xl">Vanliga frågor om transportplanering</h2>
        <div className="mt-8 max-w-3xl"><MarketingFaq items={faqs} /></div>
      </section>

      <section className="bg-sidebar text-sidebar-foreground py-16">
        <div className="container mx-auto px-4 text-center max-w-2xl">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Se hur en körning planeras på 15 minuter</h2>
          <p className="mt-4 text-sidebar-foreground/80">Boka en kort demo — ingen säljpitch, bara en konkret genomgång av hur planeringen funkar för just er.</p>
          <Button size="lg" onClick={() => openLead('final')} className="mt-7 h-12 px-8 bg-primary-foreground text-primary hover:bg-primary-foreground/90">
            Boka 15 min demo <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </section>

      <LeadFormModal open={open} onOpenChange={setOpen} />
      </main>
      <MarketingFooter />
    </div>
  );
}