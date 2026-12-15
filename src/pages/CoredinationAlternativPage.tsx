import { ProductScreenshot } from '@/components/ProductScreenshot';
import { MarketingOffer } from '@/components/MarketingOffer';
import { SUBSCRIPTION_PRICE, MONTHLY_FEE_SEK, SETUP_FEE_SEK, formatSek } from '@/lib/transport-pricing';
import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';
import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { CreditCard, Layers, Check, X, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import { MarketingFaq } from '@/components/MarketingFaq';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { usePageMeta } from '@/lib/use-page-meta';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.5, ease: 'easeOut' as const } }),
};

export default function CoredinationAlternativPage() {
  usePageMeta({
    title: 'Alternativ till Coredination | Aurora Transport',
    description: 'Jämför pris per användare hos Coredination med pris per företag hos Aurora Transport. Se startavgift, kostnad första året och villkor för uppsägning.',
    canonical: 'https://auroratransport.se/coredination-alternativ',
  });

  useBreadcrumbJsonLd(useMemo(() => [
    { name: 'Hem', url: 'https://auroratransport.se/' },
    { name: 'Coredination alternativ', url: 'https://auroratransport.se/coredination-alternativ' },
  ], []));

  return (
    <div className="marketing-page marketing-detail">
      <Navbar />
      <main id="main-content">
      <Hero />

      <ProductScreenshot view="calendar" />
      <WhySwitch />
      <ComparisonTable />
      <ForWho />
      <FaqSection />
      <FinalCta />
      <p className="py-6 text-center"><Link className="underline" to="/vad-kostar-transportledningssystem">Se pris och räkneexempel för Aurora Transport</Link></p>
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
        <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="inline-flex px-4 py-1.5 rounded-full bg-amber-500/10 text-sm font-medium text-amber-700 mb-6">
          Byter från Coredination?
        </motion.span>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-4xl sm:text-5xl font-bold text-foreground leading-tight mb-6">
          Ett tydligt <span className="text-primary">Coredination-alternativ</span> för svenska transportföretag
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="text-xl text-muted-foreground leading-relaxed mb-8 max-w-2xl mx-auto">
          Coredination tar betalt per användare. Hos Aurora ingår alla förare i företagets månadspris. Räkna med startavgiften när ni jämför första året.
        </motion.p>
        <MarketingOffer />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Button size="lg" asChild className="rounded-xl px-8 py-6 text-base font-semibold">
            <Link to="/register">Starta gratis provperiod</Link>
          </Button>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="flex justify-center flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground mt-8">
          <span>✓ Ingen bindningstid</span>
          <span>✓ Obegränsat antal förare</span>
          <span>✓ Förarapp i webbläsaren</span>
        </motion.div>
      </div>
    </section>
  );
}

function WhySwitch() {
  const cards = [
    { icon: CreditCard, title: 'Räkna på första året', desc: 'Ta med startavgiften hos Aurora och räkna på antalet användare hos Coredination. Jämför samma antal betalda månader.' },
    { icon: Layers, title: 'Välj nivå per användare', desc: 'Hos Coredination kan ni kombinera abonnemang. Kontrollera till exempel vilka som behöver återkommande order eller attestering i Plus.' },
    { icon: Users, title: 'Prova med en förare', desc: 'Låt föraren ta emot ett uppdrag, rapportera sin tid och bekräfta leveransen. Kontrollera sedan kontorets underlag i båda systemen.' },
  ];
  return (
    <section className="py-20 bg-muted">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} custom={0} variants={fadeUp} className="text-3xl sm:text-4xl font-bold text-foreground text-center mb-4">
          Så jämför ni systemen för ert åkeri
        </motion.h2>
        <motion.p initial="hidden" whileInView="visible" viewport={{ once: true }} custom={1} variants={fadeUp} className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
          Utgå från en vanlig arbetsvecka och de funktioner ni faktiskt använder.
        </motion.p>
        <div className="grid md:grid-cols-3 gap-6">
          {cards.map((c, i) => (
            <motion.div key={c.title} custom={i} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="bg-background rounded-xl border border-border p-6">
              <div className="w-11 h-11 rounded-lg bg-amber-500/10 flex items-center justify-center mb-4">
                <c.icon className="h-5 w-5 text-amber-600" />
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

function ComparisonTable() {
  const rows = [
    ['Månadspris', `${formatSek(MONTHLY_FEE_SEK)} per företag, exkl. moms. Obegränsat antal förare.`, 'Per användare. Start 290 kr, Arbetsorder 375 kr och Plus 519 kr.'],
    ['Uppstart', `${formatSek(SETUP_FEE_SEK)} i startavgift för konfiguration och genomgång, exkl. moms.`, 'Ingen installationsavgift.'],
    ['Bindningstid', 'Ingen bindningstid.', 'Ingen bindningstid.'],
    ['Uppsägning', 'När som helst. Abonnemanget avslutas vid betalperiodens slut.', 'Ingen uppsägningstid.'],
    ['Kostnadsfri provperiod', '14 dagar.', '14 dagar.'],
  ];
  return (
    <section className="py-20 bg-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <h2 className="text-3xl sm:text-4xl font-bold text-foreground text-center mb-8">
          Aurora Transport och Coredination
        </h2>
        <div className="overflow-x-auto rounded-xl border border-border" role="region" aria-label="Priser och villkor" tabIndex={0}>
          <table className="w-full text-left text-sm leading-6">
            <thead className="bg-muted">
              <tr>
                <th scope="col" className="p-4">Villkor</th>
                <th scope="col" className="p-4 min-w-44">Aurora Transport</th>
                <th scope="col" className="p-4 min-w-44">Coredination</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([feature, aurora, core]) => (
                <tr key={feature} className="border-t border-border align-top">
                  <th scope="row" className="p-4 font-medium">{feature}</th>
                  <td className="p-4">{aurora}</td>
                  <td className="p-4">{core}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 className="mt-8 text-xl font-semibold">Vad kostar tolv betalda månader?</h3>
        <p className="mt-3 leading-7">
          Aurora kostar {formatSek(12 * MONTHLY_FEE_SEK + SETUP_FEE_SEK)} exkl. moms inklusive uppstart.
          Med Coredination Start blir listpriset för en användare {formatSek(12 * 290)} och för fem användare {formatSek(12 * 290 * 5)}.
          Räkneexemplet utgår från samma abonnemang hela året utan rabatter. Funktionerna skiljer sig mellan paketen.
        </p>
        <p className="mt-5 text-sm text-muted-foreground">
          Aurora Media AB har gjort jämförelsen utifrån{' '}
          <a className="underline" href="https://www.coredination.com/priser/">Coredinations prislista och vanliga frågor</a> och{' '}
          <Link className="underline" to="/villkor">Aurora Transports villkor</Link>. Uppgifterna kontrollerades <time dateTime="2026-12-15">15 december 2026</time>.
        </p>
      </div>
    </section>
  );
}

function ForWho() {
  const good = [
    'Litet/medelstort transportföretag',
    'Vill komma igång direkt',
    'Fast förutsägbart pris',
    'Ingen bindningstid',
  ];
  const notFor = [
    'Avancerade bygg-protokoll',
    'Maskinuthyrning med daglig tillsyn',
  ];
  return (
    <section className="py-20 bg-muted">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} custom={0} variants={fadeUp} className="text-3xl sm:text-4xl font-bold text-foreground text-center mb-12">
          Är Aurora Transport rätt för dig?
        </motion.h2>
        <div className="grid sm:grid-cols-2 gap-6">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} custom={0} variants={fadeUp} className="bg-background rounded-xl border border-border p-6">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2"><Check className="h-5 w-5 text-green-600" /> Perfekt för dig om du…</h3>
            <ul className="space-y-3">
              {good.map(g => (
                <li key={g} className="flex items-start gap-2 text-sm text-muted-foreground"><Check className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />{g}</li>
              ))}
            </ul>
          </motion.div>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} custom={1} variants={fadeUp} className="bg-background rounded-xl border border-border p-6">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2"><X className="h-5 w-5 text-muted-foreground" /> Kanske inte rätt om du behöver…</h3>
            <ul className="space-y-3">
              {notFor.map(n => (
                <li key={n} className="flex items-start gap-2 text-sm text-muted-foreground"><span className="text-muted-foreground/50 mt-0.5 shrink-0">—</span>{n}</li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function FaqSection() {
  const faqs = [
    { q: 'Kan jag importera data från Coredination?', a: 'Kontakta oss före bytet och beskriv vilka register och öppna uppdrag ni vill flytta. Vi går igenom vad som går att importera och vilka uppgifter ni behöver lägga in manuellt.' },
    { q: 'Vad kostar det jämfört med Coredination?', a: `Aurora kostar ${SUBSCRIPTION_PRICE} Hos Coredination väljer ni ett abonnemang per användare och betalar ingen installationsavgift.` },
    { q: 'Vilket system passar bäst?', a: 'Prova ett uppdrag som ställer krav på planering, tidrapportering och fakturaunderlag. Kontrollera vilka funktioner ni behöver i mobil och på kontor innan ni väljer abonnemang.' },
    { q: 'Har något av systemen bindningstid?', a: 'Nej. Hos Aurora gäller uppsägningen från betalperiodens slut. Coredination anger att de saknar både bindningstid och uppsägningstid.' },
  ];
  return (
    <section className="py-20 bg-background">
      <div className="max-w-2xl mx-auto px-4 sm:px-6">
        <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} custom={0} variants={fadeUp} className="text-3xl sm:text-4xl font-bold text-foreground text-center mb-12">
          Vanliga frågor vid byte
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
          Redo att byta till enklare och mer förutsägbart?
        </motion.h2>
        <motion.p initial="hidden" whileInView="visible" viewport={{ once: true }} custom={1} variants={fadeUp} className="text-slate-400 mb-8">
          {SUBSCRIPTION_PRICE} Obegränsat antal förare och ingen bindningstid.
        </motion.p>
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} custom={2} variants={fadeUp}>
          <Button size="lg" asChild className="rounded-xl px-10 py-6 text-base font-semibold bg-white text-[hsl(222,47%,11%)] hover:bg-white/90">
            <Link to="/register">Skapa ditt konto nu</Link>
          </Button>
        </motion.div>
        <motion.p initial="hidden" whileInView="visible" viewport={{ once: true }} custom={3} variants={fadeUp} className="mt-6">
          <a href="mailto:info@auroramedia.se" className="text-slate-400 text-sm hover:text-white transition-colors">info@auroramedia.se</a>
        </motion.p>
      </div>
    </section>
  );
}

function Footer() { return <MarketingFooter />; }
