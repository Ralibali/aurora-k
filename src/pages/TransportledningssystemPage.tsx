import { ProductScreenshot } from '@/components/ProductScreenshot';
import { MarketingOffer } from '@/components/MarketingOffer';
import { SUBSCRIPTION_PRICE } from '@/lib/transport-pricing';
import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';
import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Truck, Zap, Clock, Users, MapPin, Smartphone, FileText, MessageSquare, FileSpreadsheet, Phone } from 'lucide-react';
import { motion } from 'framer-motion';
import { MarketingFaq } from '@/components/MarketingFaq';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { usePageMeta } from '@/lib/use-page-meta';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.5, ease: 'easeOut' as const } }),
};

export default function TransportledningssystemPage() {
  usePageMeta({
    title: 'Vad är ett transportledningssystem (TMS)? | Aurora Transport',
    description: 'Ett transportledningssystem samlar planering, körorder, tider och fakturaunderlag. Se vad ett litet åkeri behöver och vilka misstag ni kan undvika.',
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
      <ProblemSection />
      <HowItWorks />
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
    <section className="pt-20 pb-20 bg-background" style={{ backgroundImage: 'radial-gradient(circle, hsl(var(--border)) 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
        <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="inline-flex px-4 py-1.5 rounded-full bg-primary/10 text-sm font-medium text-primary mb-6">
          Enkelt · Svenskt · Fast pris
        </motion.span>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-4xl sm:text-5xl font-bold text-foreground leading-tight mb-6">
          Vad är ett transportledningssystem?
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="text-xl text-muted-foreground leading-relaxed mb-8 max-w-2xl mx-auto">
          Ett transportledningssystem (TMS) samlar planering, körorder, tider och fakturaunderlag på ett ställe. Trafikledaren ser vad som ska köras och vem som kör. Föraren ser sina uppdrag i mobilen.
        </motion.p>
        <MarketingOffer />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Button size="lg" asChild className="rounded-xl px-8 py-6 text-base font-semibold">
            <Link to="/boka-demo">Boka genomgång</Link>
          </Button>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="flex justify-center flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground mt-8">
          <span>✓ Ingen bindningstid</span>
          <span>✓ Hjälp med onboarding</span>
          <span>✓ Support på svenska</span>
        </motion.div>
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

function ProblemSection() {
  const cards = [
    { icon: MessageSquare, title: 'Uppdrag via SMS', desc: 'Förare missar jobb när allt sköts via meddelanden och telefonsamtal.' },
    { icon: FileSpreadsheet, title: 'Kalkylark istället för system', desc: 'Tidrapporter, uppdrag och löneunderlag blandas i olika filer.' },
    { icon: Phone, title: 'Planering via telefon', desc: 'Du ringer runt för att hitta ledig förare. Varje gång.' },
  ];
  return (
    <section className="py-20 bg-muted">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} custom={0} variants={fadeUp} className="text-3xl sm:text-4xl font-bold text-foreground text-center mb-12 max-w-2xl mx-auto">
          Kör du fortfarande uppdrag via SMS och Excel?
        </motion.h2>
        <div className="grid md:grid-cols-3 gap-6">
          {cards.map((c, i) => (
            <motion.div key={c.title} custom={i} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="bg-background rounded-xl border border-border p-6">
              <div className="w-11 h-11 rounded-lg bg-destructive/10 flex items-center justify-center mb-4">
                <c.icon className="h-5 w-5 text-destructive" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">{c.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{c.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { num: '01', title: 'Skapa konto', desc: '2 minuter' },
    { num: '02', title: 'Bjud in förare', desc: 'De får mail' },
    { num: '03', title: 'Skapa uppdrag', desc: 'Föraren ser det direkt' },
    { num: '04', title: 'Rapportera', desc: 'Tiderna sparas på uppdraget' },
  ];
  return (
    <section className="py-20 bg-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} custom={0} variants={fadeUp} className="text-3xl sm:text-4xl font-bold text-foreground text-center mb-14">
          Igång på fyra steg.
        </motion.h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((s, i) => (
            <motion.div key={s.num} custom={i} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center">
              <div className="text-5xl font-mono font-bold text-primary/15 mb-3">{s.num}</div>
              <h3 className="font-semibold text-foreground text-lg mb-1">{s.title}</h3>
              <p className="text-sm text-muted-foreground">{s.desc}</p>
            </motion.div>
          ))}
        </div>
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
        <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} custom={0} variants={fadeUp} className="text-3xl sm:text-4xl font-bold text-foreground text-center mb-14">
          Allt ett transportföretag behöver.
        </motion.h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <motion.div key={f.title} custom={i} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="bg-background rounded-xl border border-border p-6 hover:shadow-md transition-shadow">
              <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <f.icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </motion.div>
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
    { q: 'Passar det för mitt lilla åkeri?', a: 'Absolut. Aurora Transport är byggt specifikt för små och medelstora transport- och bemanningsföretag. Fast pris oavsett storlek.' },
    { q: 'Vad skiljer er från Coredination?', a: 'Coredination har abonnemang per användare. Hos Aurora ingår alla förare i månadspriset per företag, och en startavgift tillkommer.' },
    { q: 'Behöver mina förare ladda ner en app?', a: 'Nej. Aurora Transport är en PWA som fungerar direkt i mobilens webbläsare utan installation.' },
    { q: 'Kan jag testa innan jag bestämmer mig?', a: 'Ja, i 14 dagar utan betalkort. Kontot pausas om du inte startar en prenumeration.' },
  ];
  return (
    <section className="py-20 bg-muted">
      <div className="max-w-2xl mx-auto px-4 sm:px-6">
        <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} custom={0} variants={fadeUp} className="text-3xl sm:text-4xl font-bold text-foreground text-center mb-12">
          Vanliga frågor
        </motion.h2>
        <MarketingFaq items={faqs} />
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="py-20 bg-[hsl(222,47%,11%)] text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
        <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} custom={0} variants={fadeUp} className="text-3xl sm:text-4xl font-bold mb-4">
          Redo att digitalisera din transportplanering?
        </motion.h2>
        <motion.p initial="hidden" whileInView="visible" viewport={{ once: true }} custom={1} variants={fadeUp} className="text-slate-400 mb-8">
          {SUBSCRIPTION_PRICE} Obegränsat antal förare och ingen bindningstid.
        </motion.p>
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} custom={2} variants={fadeUp}>
          <Button size="lg" asChild className="rounded-xl px-10 py-6 text-base font-semibold bg-white text-[hsl(222,47%,11%)] hover:bg-white/90">
            <Link to="/register">Skapa ditt konto nu</Link>
          </Button>
        </motion.div>
      </div>
    </section>
  );
}

function Footer() { return <MarketingFooter />; }
