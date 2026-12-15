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
    title: 'Transportledningssystem för åkerier | Aurora Transport',
    description: `Samla åkeriets körorder, tidrapporter och fakturaunderlag. ${SUBSCRIPTION_PRICE}`,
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
      <ProblemSection />
      <HowItWorks />
      <FeaturesGrid />
      <ComparisonTable />
      <SeoTextSection />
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
          Transportledningssystem för åkerier som vill slippa Excel-kaos
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="text-xl text-muted-foreground leading-relaxed mb-8 max-w-2xl mx-auto">
          Planera uppdrag, tilldela förare, följ arbetet i realtid och skapa tydliga tid- och fakturaunderlag — i ett system som teamet faktiskt orkar använda.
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
    { num: '04', title: 'Rapportera', desc: 'Tidrapport automatiskt' },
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
    { icon: Clock, title: 'Automatisk tidrapportering', desc: 'Förare stämplar in och ut. Timmar beräknas automatiskt.' },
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

function SeoTextSection() {
  return (
    <section className="py-20 bg-background border-t border-border">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-6">
          Vad är ett transportledningssystem?
        </h2>
        <div className="prose prose-slate max-w-none text-muted-foreground leading-relaxed space-y-4">
          <p>
            Ett transportledningssystem hjälper åkerier, budföretag och transportteam att samla planering,
            uppdrag, förare, tidrapportering och fakturaunderlag på ett ställe. Istället för att jobba
            med telefon, SMS, WhatsApp och kalkylark får transportledaren en tydlig översikt över vad som
            ska göras, vem som kör och vilka uppdrag som är klara.
          </p>
          <p>
            Aurora Transport är byggt för svenska transportföretag som vill ha ett enkelt system utan
            lång implementation, dyra användarlicenser eller krångliga utbildningar. Förare kan använda
            systemet direkt i mobilen, och administratörer får bättre kontroll över uppdrag, tider och
            underlag.
          </p>
          <h3 className="text-xl font-semibold text-foreground mt-6 mb-3">Transportledning utan tung implementation</h3>
          <p>
            Många traditionella transportledningssystem är byggda för stora organisationer. Aurora Transport
            fokuserar istället på små och medelstora företag som behöver komma igång snabbt,
            arbeta mer strukturerat och minska tiden som läggs på manuell administration.
          </p>
        </div>
      </div>
    </section>
  );
}

function FaqSection() {
  const faqs = [
    { q: 'Vad är ett transportledningssystem?', a: 'Ett system som hjälper transportföretag att planera, tilldela och följa upp uppdrag digitalt — istället för via telefon, SMS eller kalkylark.' },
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
