import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';
import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Truck, CreditCard, Layers, Users, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { DemoBookingModal } from '@/components/DemoBookingModal';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { usePageMeta } from '@/lib/use-page-meta';
import { MONTHLY_FEE_SEK, SETUP_FEE_SEK, formatSek } from '@/lib/transport-pricing';

const auroraPrice = `${formatSek(MONTHLY_FEE_SEK)}/mån för hela åkeriet och ${formatSek(SETUP_FEE_SEK)} i startavgift, exkl. moms`;

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.5, ease: 'easeOut' as const } }),
};

type CompetitorPage = {
  slug: string;
  name: string;
  title: string;
  description: string;
  heroSub: string;
  sources: { url: string; label: string }[];
  arguments: { title: string; desc: string }[];
  rows: { feature: string; aurora: string; competitor: string }[];
  faqs: { q: string; a: string }[];
};

const pages: CompetitorPage[] = [
  {
    slug: 'opter-alternativ',
    name: 'Opter',
    title: 'Opter-alternativ för små åkerier | Aurora Transport',
    description: 'Jämför pris och införande. Opter baserar månadspriset på fordon och sändningar. Aurora Transport har ett fast månadspris och en startavgift.',
    heroSub: 'Hos Opter styr antalet bilar och sändningar månadspriset. Aurora Transport tar ett fast pris för åkeriet. Räkna på en vanlig månad och ta med införandet när ni jämför offerterna.',
    sources: [{ url: 'https://opter.com/fragor-och-svar/', label: 'Opters frågor och svar om pris och införande' }],
    arguments: [
      { title: 'Räkna på trafikvolymen', desc: 'Be Opter räkna på ert antal bilar och sändningar under en normal månad och under högsäsong.' },
      { title: 'Planera uppstarten', desc: 'Hos Opter arbetar er systemägare tillsammans med en driftsättningskonsult. Hos Aurora kan ni själva registrera ett konto och prova körorderflödet.' },
      { title: 'Följ en körorder', desc: 'Låt en förare rapportera ett genomfört uppdrag. Be sedan kontoret ta fram samma uppdrag som fakturaunderlag vid båda demonstrationerna.' },
    ],
    rows: [
      { feature: 'Prismodell', aurora: auroraPrice, competitor: 'Fast månadsavgift utifrån antal bilar och sändningar.' },
      { feature: 'Införande', aurora: 'Självregistrering och introduktion.', competitor: 'Egen systemägare med stöd av Opters driftsättningskonsult.' },
      { feature: 'I abonnemanget', aurora: 'Körorder, förarapp, tidrapportering och fakturaunderlag.', competitor: 'Funktioner, support och uppgraderingar ingår i månadsavgiften.' },
    ],
    faqs: [
      { q: 'Är Aurora Transport ett direkt Opter-byte?', a: 'Aurora Transport täcker kärnflödet för små åkerier: uppdrag, förare, tidrapportering, GPS och fakturaunderlag. Kontrollera era integrationer och hur öppna uppdrag ska föras över innan ni väljer system.' },
      { q: 'Vad kostar Aurora jämfört med Opter?', a: `Aurora kostar ${auroraPrice}. Be Opter om pris för era fordon och sändningar och jämför kostnaden för ett helt år.` },
      { q: 'Passar Aurora för ett litet åkeri?', a: 'Ja, Aurora är byggt för åkerier och budfirmor som vill komma bort från Excel och telefon utan att starta ett stort IT-projekt.' },
      { q: 'Kan jag testa själv?', a: 'Ja. Skapa konto eller boka demo så kan du se flödet direkt.' },
    ],
  },
  {
    slug: 'workify-alternativ',
    name: 'Workify',
    title: 'Workify-alternativ med fast teampris | Aurora Transport',
    description: 'Jämför Workifys paket per person och dag med Aurora Transports fasta pris per åkeri. Se vad som ingår i uppstarten och hur ni räknar på samma arbetsflöde.',
    heroSub: 'Workify tar betalt per användare och modul. Aurora Transport har ett fast månadspris för åkeriet och en separat startavgift. Jämför vad era förare och transportledare behöver under första året.',
    sources: [
      { url: 'https://workifyapp.se/pris/', label: 'Workifys paket och priser' },
      { url: 'https://workifyapp.se/faq/', label: 'Workifys frågor och svar om införande och uppsägning' },
    ],
    arguments: [
      { title: 'Räkna med hela arbetslaget', desc: 'Ange antal användare och vilka dagar som debiteras när ni begär pris från Workify. Hos Aurora ingår förarna i åkeriets månadspris.' },
      { title: 'Välj rätt moduler', desc: 'Workify beskriver exempelvis digital orderhantering i Bas och löneunderlag i Plus. Be om en offert med de moduler ni behöver.' },
      { title: 'Jämför första året', desc: 'Workify anger att utbildning, support och onboarding ingår. Räkna med Auroras startavgift när ni jämför totalkostnaden.' },
    ],
    rows: [
      { feature: 'Prismodell', aurora: auroraPrice, competitor: 'Per person och dag. Bas från 10 kr, Plus från 20 kr och Pro från 25 kr.' },
      { feature: 'Målgrupp', aurora: 'Åkerier, budföretag och transportbemanning.', competitor: 'Åkerier och maskinentreprenörer.' },
      { feature: 'Uppstart', aurora: 'Engångsavgiften omfattar setup och onboarding.', competitor: 'Onboarding och utbildning ingår enligt Workify.' },
      { feature: 'Avtalsvillkor', aurora: 'Ingen bindningstid.', competitor: 'Ingen bindningstid. Workify anger tre månaders uppsägningstid.' },
    ],
    faqs: [
      { q: 'Varför välja fast pris framför pris per användare?', a: 'För små transportföretag gör fast pris det enklare att bjuda in alla förare utan att kostnaden ändras varje gång teamet växer.' },
      { q: 'Har Aurora obegränsat antal förare?', a: 'Ja. Förare och admins ingår i samma fasta månadspris.' },
      { q: 'Är Aurora bara för transport?', a: 'Ja, Aurora Transport är renodlat för åkerier, budfirmor och transportbemanning.' },
      { q: 'Kan jag säga upp när jag vill?', a: 'Ja. Aurora har ingen bindningstid.' },
    ],
  },

];

function getPage(pathname: string) {
  const slug = pathname.replace(/^\/|\/$/g, '');
  return pages.find(page => page.slug === slug) ?? pages[0];
}

export default function KonkurrentAlternativPage() {
  const location = useLocation();
  const [demoOpen, setDemoOpen] = useState(false);
  const page = getPage(location.pathname);
  const canonical = `https://auroratransport.se/${page.slug}`;

  usePageMeta({ title: page.title, description: page.description, canonical });
  useBreadcrumbJsonLd(useMemo(() => [
    { name: 'Hem', url: 'https://auroratransport.se/' },
    { name: `${page.name} alternativ`, url: canonical },
  ], [canonical, page.name]));

  return (
    <div className="marketing-page marketing-detail">
      <Navbar />
      <main id="main-content">
      <Hero page={page} onDemo={() => setDemoOpen(true)} />
      <WhySwitch page={page} />
      <ComparisonTable page={page} />
      <aside aria-label="Underlag för jämförelsen" className="mx-auto max-w-3xl px-4 pb-10 text-sm">
        <p>Aurora Media AB utvecklar Aurora Transport och har gjort jämförelsen. Uppgifterna om {page.name} kommer från leverantörens egna sidor, lästa <time dateTime="2026-12-08">8 december 2026</time>.</p>
        <p className="mt-3">För en provkörning i Aurora, följ en <Link className="underline" to="/kororder-app">körorder i förarappen</Link> och se hur <Link className="underline" to="/tidrapportering-transport">föraren tidrapporterar i mobilen</Link>.</p>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          {page.sources.map(source => <li key={source.url}><a className="underline" href={source.url}>{source.label}</a></li>)}
          <li><Link className="underline" to="/vad-kostar-transportledningssystem">Aurora Transports pris med räkneexempel</Link></li>
        </ul>
      </aside>
      <FaqSection page={page} />
      <FinalCta page={page} onDemo={() => setDemoOpen(true)} />
      </main>
      <Footer />
      <DemoBookingModal open={demoOpen} onOpenChange={setDemoOpen} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Aurora Transport',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        description: page.description,
        offers: { '@id': 'https://auroratransport.se/#offer' },
      }) }} />
    </div>
  );
}

function Navbar() { return <MarketingHeader />; }

function Hero({ page, onDemo }: { page: CompetitorPage; onDemo: () => void }) {
  return (
    <section className="pt-20 pb-20 bg-background" style={{ backgroundImage: 'radial-gradient(circle, hsl(var(--border)) 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
        <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="inline-flex px-4 py-1.5 rounded-full bg-amber-500/10 text-sm font-medium text-amber-700 mb-6">
          Letar du efter alternativ till {page.name}?
        </motion.span>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-4xl sm:text-5xl font-bold text-foreground leading-tight mb-6">
          {page.name}-alternativet för mindre transportföretag
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="text-xl text-muted-foreground leading-relaxed mb-8 max-w-2xl mx-auto">
          {page.heroSub}
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button size="lg" onClick={onDemo} className="rounded-xl px-8 py-6 text-base font-semibold">Boka demo <ArrowRight className="ml-2 h-4 w-4" /></Button>
          <Button size="lg" variant="outline" asChild className="rounded-xl px-8 py-6 text-base font-semibold"><Link to="/register">Skapa konto</Link></Button>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="flex justify-center flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground mt-8">
          <span>{auroraPrice}</span>
        </motion.div>
      </div>
    </section>
  );
}

function WhySwitch({ page }: { page: CompetitorPage }) {
  const icons = [CreditCard, Layers, Users];
  return (
    <section className="py-20 bg-muted">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} custom={0} variants={fadeUp} className="text-3xl sm:text-4xl font-bold text-foreground text-center mb-4">
          Vad behöver ert åkeri jämföra?
        </motion.h2>
        <motion.p initial="hidden" whileInView="visible" viewport={{ once: true }} custom={1} variants={fadeUp} className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
          Utgå från en veckas körningar och be båda leverantörerna visa samma uppdrag.
        </motion.p>
        <div className="grid md:grid-cols-3 gap-6">
          {page.arguments.map((arg, index) => {
            const Icon = icons[index] ?? Layers;
            return (
              <motion.div key={arg.title} custom={index} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="bg-background rounded-xl border border-border p-6">
                <div className="w-11 h-11 rounded-lg bg-amber-500/10 flex items-center justify-center mb-4"><Icon className="h-5 w-5 text-amber-600" /></div>
                <h3 className="font-semibold text-foreground mb-2">{arg.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{arg.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ComparisonTable({ page }: { page: CompetitorPage }) {
  return (
    <section className="py-20 bg-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} custom={0} variants={fadeUp} className="text-3xl sm:text-4xl font-bold text-foreground text-center mb-12">
          Aurora Transport vs {page.name}
        </motion.h2>
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead><tr><th className="text-left px-5 py-3.5 text-muted-foreground font-medium bg-muted">Jämförelse</th><th className="px-5 py-3.5 text-center font-semibold text-primary-foreground bg-primary">Aurora Transport</th><th className="px-5 py-3.5 text-center text-muted-foreground font-medium bg-muted">{page.name}</th></tr></thead>
            <tbody>
              {page.rows.map((row, index) => (
                <tr key={row.feature} className={index % 2 === 0 ? 'bg-background' : 'bg-muted/50'}>
                  <td className="px-5 py-3 text-foreground font-semibold">{row.feature}</td>
                  <td className="px-5 py-3 text-center bg-primary/5 font-medium text-primary">{row.aurora}</td>
                  <td className="px-5 py-3 text-center text-muted-foreground">{row.competitor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      </div>
    </section>
  );
}

function FaqSection({ page }: { page: CompetitorPage }) {
  return (
    <section className="py-20 bg-muted">
      <div className="max-w-2xl mx-auto px-4 sm:px-6">
        <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} custom={0} variants={fadeUp} className="text-3xl sm:text-4xl font-bold text-foreground text-center mb-12">Vanliga frågor</motion.h2>
        <Accordion type="single" collapsible className="space-y-3">
          {page.faqs.map((faq, i) => (
            <AccordionItem key={faq.q} value={`faq-${i}`} className="bg-background rounded-xl border border-border px-5">
              <AccordionTrigger className="text-left font-medium text-foreground hover:no-underline py-4">{faq.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground pb-4">{faq.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: page.faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }) }} />
      </div>
    </section>
  );
}

function FinalCta({ page, onDemo }: { page: CompetitorPage; onDemo: () => void }) {
  return (
    <section className="py-20 bg-[hsl(222,47%,11%)] text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
        <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} custom={0} variants={fadeUp} className="text-3xl sm:text-4xl font-bold mb-4">
          Se om Aurora är rätt {page.name}-alternativ för dig
        </motion.h2>
        <motion.p initial="hidden" whileInView="visible" viewport={{ once: true }} custom={1} variants={fadeUp} className="text-slate-400 mb-8">
          {auroraPrice}. Ingen bindningstid.
        </motion.p>
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} custom={2} variants={fadeUp} className="flex flex-col sm:flex-row justify-center gap-3">
          <Button size="lg" onClick={onDemo} className="rounded-xl px-10 py-6 text-base font-semibold bg-white text-[hsl(222,47%,11%)] hover:bg-white/90">Boka demo</Button>
          <Button size="lg" asChild variant="outline" className="rounded-xl px-10 py-6 text-base font-semibold border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"><Link to="/register">Skapa konto</Link></Button>
        </motion.div>
      </div>
    </section>
  );
}

function Footer() { return <MarketingFooter />; }
