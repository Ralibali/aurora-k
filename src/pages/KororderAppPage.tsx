import { ProductScreenshot } from '@/components/ProductScreenshot';
import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';
import { Link } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Truck, ArrowRight, CircleCheck as CheckCircle2, Smartphone, MapPin, Signature, Camera, Clock, WifiOff } from 'lucide-react';
import { motion } from 'framer-motion';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { usePageMeta } from '@/lib/use-page-meta';
import { LeadFormModal } from '@/components/LeadFormModal';
import { track } from '@/lib/track';
import { formatSek, MONTHLY_FEE_SEK, SETUP_FEE_SEK } from '@/lib/transport-pricing';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.06, duration: 0.5, ease: 'easeOut' as const } }),
};

export default function KororderAppPage() {
  const [open, setOpen] = useState(false);
  const openLead = (src: string) => { track('cta_click', { cta: 'book_demo', source: src, page: 'kororder-app' }); setOpen(true); };

  usePageMeta({
    title: 'Körorder och tidrapport i mobilen | Aurora Transport',
    description: 'Se hur föraren öppnar en körorder, registrerar start och stopp och sparar foto och signatur i mobilen. Följ körningen till förarens tidrapport.',
    canonical: 'https://auroratransport.se/kororder-app',
  });
  useBreadcrumbJsonLd(useMemo(() => [
    { name: 'Hem', url: 'https://auroratransport.se/' },
    { name: 'Körorderappen', url: 'https://auroratransport.se/kororder-app' },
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

      <section className="container mx-auto px-4 pt-16 pb-12 md:pt-24">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary px-3 py-1 text-xs font-medium">Ingår i Aurora Transport</div>
          <h1 className="mt-5 text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1] [hyphens:auto]">
            Körorderappen samlar dagens uppdrag i mobilen
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-2xl">
            Föraren ser adress och instruktioner i mobilen. Starttid, sluttid, foto och mottagarens signatur hör till samma körorder.
          </p>
          <p className="mt-3 text-base text-muted-foreground max-w-2xl">
            I tidrapporten ser föraren sina slutförda uppdrag för veckan eller månaden.{' '}
            <Link to="/tidrapportering-transport" className="font-medium text-primary underline underline-offset-4">Se hur tidrapporteringen fungerar och räkna ut timmar efter rast</Link>.
          </p>
          <p className="mt-4 text-sm text-muted-foreground max-w-2xl">
            Körorderappen ingår i Aurora Transport för {formatSek(MONTHLY_FEE_SEK)} per månad för hela bolaget, med {formatSek(SETUP_FEE_SEK)} i engångsavgift för uppstart. Priserna är exkl. moms.{' '}
            <Link to="/vad-kostar-transportledningssystem" className="font-medium text-primary underline underline-offset-4">Se vad som ingår och första årets kostnad</Link>.
          </p>
          <div className="mt-7 flex flex-col sm:flex-row gap-3">
            <Button size="lg" onClick={() => openLead('hero')} className="h-12 px-6">Boka 15 min demo <ArrowRight className="ml-1 h-4 w-4" /></Button>
            <Button size="lg" variant="outline" asChild className="h-12 px-6"><Link to="/">Se hela produkten</Link></Button>
          </div>
          <ul className="mt-7 grid grid-cols-2 gap-y-2 gap-x-6 text-sm text-muted-foreground max-w-lg">
            {['Uppdrag & signatur i appen', 'GPS och tidrapporter', 'Funkar offline', `Ingår i ${formatSek(MONTHLY_FEE_SEK)}/mån`].map(t => (
              <li key={t} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" />{t}</li>
            ))}
          </ul>
        </div>
      </section>
      <ProductScreenshot view="driver" />


      <section className="bg-card border-y border-border py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Vad ser föraren och kontoret på en körorder?</h2>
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
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight max-w-2xl">Vanliga frågor om digital körorder</h2>
        <Accordion type="single" collapsible className="mt-8 max-w-3xl">
          {[
            { q: 'Vad är en körorder?', a: 'Körordern är förarens arbetsorder: vad som ska hämtas, var det ska lämnas, hos vem och när. I Aurora Transport är den digital — alltid uppdaterad i förarens mobil.' },
            { q: 'Måste föraren ladda ner en app?', a: 'Nej, det fungerar direkt i mobilens webbläsare som en PWA. Föraren kan lägga den på hemskärmen som en vanlig app.' },
            { q: 'Vad händer om föraren saknar täckning?', a: 'Appen sparar signaturer, foton och status lokalt och synkar automatiskt när uppkoppling finns igen.' },
            { q: 'Vad kostar körorderappen?', a: `Den ingår i Aurora Transport: ${formatSek(MONTHLY_FEE_SEK)} per månad för hela bolaget och ${formatSek(SETUP_FEE_SEK)} i engångsavgift för uppstart, exklusive moms. Ingen bindningstid. Boka en demo så visar vi hur den fungerar.` },
          ].map((f, i) => (
            <AccordionItem key={i} value={`q${i}`}>
              <AccordionTrigger className="text-left">{f.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <section className="bg-sidebar text-sidebar-foreground py-16">
        <div className="container mx-auto px-4 text-center max-w-2xl">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Släng papperskörordrarna idag</h2>
          <p className="mt-4 text-sidebar-foreground/80">Vi visar hur era förare får allt i mobilen — på 15 minuter.</p>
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
