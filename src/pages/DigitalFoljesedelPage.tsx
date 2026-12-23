import { MarketingOffer } from '@/components/MarketingOffer';
import { ProductScreenshot } from '@/components/ProductScreenshot';
import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';
import { Link } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Truck, ArrowRight, CircleCheck as CheckCircle2, FileText, Camera, Signature, Smartphone, Shield, Clock } from 'lucide-react';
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
  { q: 'Är en transportsedel samma sak som en följesedel?', a: 'Inte alltid. Ordet används på olika sätt, så fråga kunden vilket dokument som krävs. En följesedel beskriver godset. En fraktsedel hör till avtalet om transporten. Farligt gods och farligt avfall har egna krav på dokument.' },
  { q: 'Hur dokumenterar vi att godset har tagits emot?', a: 'Föraren kan spara mottagarens namn och signatur på uppdraget. Stäm av med beställaren vilka handlingar och bevis som krävs för körningen.' },
  { q: 'Vad händer om föraren saknar täckning?', a: 'Leveransbevis kan sparas lokalt i väntan på nät. Kontrollera att synkningen är klar innan ni räknar med att kontoret har fått underlaget.' },
  { q: 'Vad betyder POD?', a: 'POD står för Proof of Delivery, ett leveransbevis som exempelvis kan innehålla en signatur eller ett foto.' },
  { q: 'Hur förbereder vi en provkörning?', a: 'Välj ett exempeluppdrag, fyll i kundreferens och låt en förare registrera leveransen. Kontrollera sedan vilka uppgifter som syns på kontoret.' },
];

export default function DigitalFoljesedelPage() {
  const [open, setOpen] = useState(false);
  const openLead = (src: string) => { track('cta_click', { cta: 'book_demo', source: src, page: 'foljesedel' }); setOpen(true); };

  usePageMeta({
    title: 'Digital följesedel med foto och signatur | Aurora Transport',
    description: 'Se vad en följesedel ska innehålla och hur föraren sparar signatur och foto i mobilen. Kontoret kan stämma av leveransen före fakturering.',
    canonical: 'https://auroratransport.se/digital-foljesedel',
  });
  useBreadcrumbJsonLd(useMemo(() => [
    { name: 'Hem', url: 'https://auroratransport.se/' },
    { name: 'Digital följesedel', url: 'https://auroratransport.se/digital-foljesedel' },
  ], []));

  const features = [
    { icon: Signature, title: 'Kundsignatur i appen', text: 'Mottagaren signerar direkt på förarens mobil. Sparas på uppdraget.' },
    { icon: Camera, title: 'Foto vid lossning', text: 'Föraren kan ta bilder på gods, skador och leveransplats — direkt kopplade till uppdraget.' },
    { icon: FileText, title: 'Leveransbevis', text: 'Samla mottagarens namn, signatur och bilder på uppdraget.' },
    { icon: Smartphone, title: 'Funkar offline', text: 'Föraren kan signera och fota även utan täckning — synkar när nät finns.' },
    { icon: Shield, title: 'Spårbart och säkert', text: 'Kontoret kan följa upp leveransen och se vilken förare som slutförde uppdraget.' },
    { icon: Clock, title: 'Stäm av inför fakturering', text: 'Kontrollera uppdragets tider, tillägg och leveransbevis innan ni fakturerar.' },
  ];

  return (
    <div className="marketing-page marketing-detail">
      <MarketingHeader onBookDemo={() => openLead('header')} />
      <main id="main-content">

      <section className="container mx-auto px-4 pt-16 pb-12 md:pt-24">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary px-3 py-1 text-xs font-medium">Ingår i Aurora Transport</div>
          <h1 className="mt-5 text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1] [hyphens:auto]">
            Digital följesedel i förarens mobil
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-2xl">
            En följesedel beskriver vad som levereras och till vem. Med Aurora Transport skriver mottagaren under i förarens mobil. Föraren kan också ta foton. Kontoret ser leveransbeviset när uppdraget har synkats.
          </p>
          <MarketingOffer />
          <div className="mt-7 flex flex-col sm:flex-row gap-3">
            <Button size="lg" onClick={() => openLead('hero')} className="h-12 px-6">Boka 15 min demo <ArrowRight className="ml-1 h-4 w-4" /></Button>
            <Button size="lg" variant="outline" asChild className="h-12 px-6"><Link to="/">Se hela produkten</Link></Button>
          </div>
          <ul className="mt-7 grid grid-cols-2 gap-y-2 gap-x-6 text-sm text-muted-foreground max-w-lg">
            {['Signatur, foto & POD', 'Funkar offline', 'Förarapp i webbläsaren', 'Ingen bindningstid'].map(t => (
              <li key={t} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" />{t}</li>
            ))}
          </ul>
        </div>
      </section>
      <section className="container mx-auto px-4 pb-14">
        <div className="max-w-3xl">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Vad ska stå på en följesedel?</h2>
          <ul className="mt-5 list-disc space-y-2 pl-5 text-muted-foreground">
            <li>Avsändare, mottagare och leveransadress</li>
            <li>Ordernummer och kundens referens</li>
            <li>Vad som levereras: innehåll, antal kolli och vikt</li>
            <li>Datum och klockslag för leveransen</li>
            <li>Skador och annat som avviker</li>
            <li>Mottagarens namn och signatur</li>
          </ul>
          <p className="mt-5 text-muted-foreground">I Aurora Transport finns adress och referens på <Link className={guideLink} to="/kororder-app">körordern</Link>. Föraren lägger till namn, signatur och foto vid leveransen. Fattas något i efterhand kan ni följa guiden för <Link className={guideLink} to="/blogg/saknat-leveransunderlag-transport">saknat leveransunderlag</Link>.</p>
        </div>
      </section>
      <ProductScreenshot view="driver" />


      <section className="bg-card border-y border-border py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Allt en följesedel behöver — inget mer</h2>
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
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight max-w-2xl">Vanliga frågor om digital följesedel</h2>
        <div className="mt-8 max-w-3xl"><MarketingFaq items={faqs} /></div>
      </section>

      <section className="bg-sidebar text-sidebar-foreground py-16">
        <div className="container mx-auto px-4 text-center max-w-2xl">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Pappersfri leverans — på 15 minuter</h2>
          <p className="mt-4 text-sidebar-foreground/80">Vi visar exakt hur följesedeln fungerar för era uppdragstyper.</p>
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