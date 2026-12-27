import { DPA_PATH, TERMS_PATH } from '@/lib/legal';
import { SUBSCRIPTION_PRICE } from '@/lib/transport-pricing';
import { TRIAL_DAYS } from '@/lib/trial';
import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';
import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Building2, Globe, Shield, Users, Truck, Heart, Send, Loader2 } from 'lucide-react';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { usePageMeta } from '@/lib/use-page-meta';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.08, duration: 0.5, ease: 'easeOut' as const },
  }),
};

const values = [
  { icon: Truck, title: 'För transportbranschen', desc: 'Vi bygger för åkerier, budföretag och bemanningsföretag som vill samla körningar, tider och leveransbevis.' },
  { icon: Shield, title: 'Åtkomst efter roll', desc: 'Förare, administratörer och kunder har olika behörigheter. Trafiken mellan webbläsaren och tjänsten är krypterad.' },
  { icon: Heart, title: 'Pris per företag', desc: 'Obegränsat antal förare ingår i månadspriset. Startavgiften täcker konfiguration och genomgång.' },
  { icon: Users, title: 'Svensk support', desc: 'Mejla oss på vardagar. Vi svarar normalt inom en arbetsdag.' },
];

export default function AboutPage() {
  const [submitting, setSubmitting] = useState(false);

  usePageMeta({
    title: 'Om Aurora Transport — Svenskt transportledningssystem',
    description: 'Aurora Transport utvecklas av Aurora Media AB (559272-0220). Läs om transportledningssystemet, priser, avtal och hur vi hanterar personuppgifter.',
    canonical: 'https://auroratransport.se/om-oss',
    ogImage: 'https://auroratransport.se/og-image.png',
  });

  useEffect(() => {
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      "name": "Aurora Media AB",
      "url": "https://auroratransport.se",
      "logo": "https://auroratransport.se/icon-512x512.png",
      "description": "Aurora Media AB utvecklar Aurora Transport – ett modernt transportledningssystem för svenska åkerier och transportföretag.",
      "foundingDate": "2022",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Linköping",
        "addressLocality": "Linköping",
        "addressRegion": "Östergötland",
        "postalCode": "582 00",
        "addressCountry": "SE"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": 58.4108,
        "longitude": 15.6214
      },
      "contactPoint": {
        "@type": "ContactPoint",
        "email": "info@auroramedia.se",
        "contactType": "customer service"
      },
      "taxID": "559272-0220",
      "priceRange": SUBSCRIPTION_PRICE
    };

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(jsonLd);
    script.id = 'about-jsonld';
    document.head.appendChild(script);

    return () => {
      const el = document.getElementById('about-jsonld');
      if (el) el.remove();
    };
  }, []);

  useBreadcrumbJsonLd([
    { name: 'Hem', url: 'https://auroratransport.se/' },
    { name: 'Om oss', url: 'https://auroratransport.se/om-oss' },
  ]);

  return (
    <div className="marketing-page marketing-detail">
      {/* Nav */}
      <MarketingHeader />
      <main id="main-content">

      {/* Hero */}
      <section className="py-20 md:py-28">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <motion.h1
            className="text-3xl md:text-5xl font-extrabold tracking-tight mb-6"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
          >
            Vi digitaliserar Sveriges transportbransch
          </motion.h1>
          <motion.p
            className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}
          >
            Aurora Transport är byggt av Aurora Media AB – ett svenskt teknikbolag med passion för att göra vardagen enklare för transportföretag, åkerier och budföretag i hela Norden.
          </motion.p>
        </div>
      </section>

      {/* About section */}
      <section className="py-16 bg-card border-y border-border">
        <div className="max-w-4xl mx-auto px-4 space-y-8">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={0}>
            <div className="flex items-center gap-3 mb-4">
              <Building2 className="w-6 h-6 text-primary" />
              <h2 className="text-2xl font-bold">Om Aurora Media AB</h2>
            </div>
            <div className="prose prose-lg max-w-none text-muted-foreground space-y-4">
              <p>
                <strong>Aurora Media AB</strong> (org.nr 559272-0220) utvecklar Aurora Transport för små och medelstora transportföretag.
                Trafikledaren planerar körningar på kontoret och föraren ser uppdraget i mobilens webbläsare. När jobbet är klart finns tider och leveransbevis kvar för avstämning.
              </p>
              <p>
                Ni kan prova tjänsten gratis i {TRIAL_DAYS} dagar utan betalkort. Kontot pausas om ni inte startar en prenumeration.
                Vid prenumeration betalar ni <strong>{SUBSCRIPTION_PRICE}</strong> Obegränsat antal förare ingår.
              </p>
              <p>
                Det finns ingen bindningstid. Ni kan säga upp när som helst. Prenumerationen avslutas vid betalperiodens slut.
                Läs våra <Link className="underline" to={TERMS_PATH}>allmänna villkor</Link> eller <Link className="underline" to="/vad-kostar-transportledningssystem">räkna på första året</Link>.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Vision */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 space-y-8">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={0}>
            <div className="flex items-center gap-3 mb-4">
              <Globe className="w-6 h-6 text-primary" />
              <h2 className="text-2xl font-bold">Vår vision</h2>
            </div>
            <div className="prose prose-lg max-w-none text-muted-foreground space-y-4">
              <p>
                Transportbranschen är ryggraden i svensk ekonomi, men många åkerier kämpar fortfarande med pappersbaserade rutiner, Excel-listor och fragmenterade system. Vi vill ändra på det.
              </p>
              <p>
                Vår vision är att varje transportföretag i Norden – oavsett storlek – ska ha tillgång till ett modernt, intuitivt och prisvärt transportledningssystem. Ett system som sparar tid, minskar fel och ger full kontroll över verksamheten från dag ett.
              </p>
              <p>
                Vi bygger Aurora Transport för små svenska åkerier och bemanningsföretag. Läs <Link className="underline" to="/akeri-system">vad åkerisystemet klarar</Link> och <Link className="underline" to="/transportledningssystem">vad ett transportledningssystem är</Link>. Varje funktion vi bygger löser ett verkligt problem som åkeriägare, trafikledare och förare möter i sin vardag. Det är så vi skiljer oss från generella projektverktyg och dyra enterprise-lösningar.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Values */}
      <section className="py-16 bg-card border-y border-border">
        <div className="max-w-5xl mx-auto px-4">
          <motion.h2
            className="text-2xl font-bold text-center mb-12"
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={0}
          >
            Det vi står för
          </motion.h2>
          <div className="grid sm:grid-cols-2 gap-8">
            {values.map((v, i) => (
              <motion.div
                key={v.title}
                className="flex gap-4"
                initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={i}
              >
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <v.icon className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-1">{v.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{v.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* SEO block */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={0}>
            <h2 className="text-2xl font-bold mb-6">Så fungerar underlag och personuppgifter</h2>
            <div className="prose prose-lg max-w-none text-muted-foreground space-y-4">
              <p>
                Föraren kan registrera tider, ta bilder och spara mottagarens signatur. På kontoret kan ni sedan kontrollera uppdragets tider, tillägg och priser.
                Ni ansvarar för att granska löneunderlag och fakturaunderlag före användning och sköter bokföringen i ert ekonomisystem.
              </p>
              <p>
                Företaget är personuppgiftsansvarigt för de uppgifter det behandlar i tjänsten. Aurora Media AB är personuppgiftsbiträde.
                Företaget behöver informera förare och säkerställa att det finns rättslig grund för exempelvis positionsdelning under pågående uppdrag.
              </p>
              <p>
                Vårt <Link className="underline" to={DPA_PATH}>personuppgiftsbiträdesavtal</Link> beskriver underbiträden, säkerhetsåtgärder och villkor för överföring utanför EU/EES.
                Kontakta oss för information om var uppgifterna behandlas och vilka skyddsåtgärder som gäller.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Contact Form */}
      <section className="py-20 bg-card border-y border-border" id="kontakt">
        <div className="max-w-2xl mx-auto px-4">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={0} className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold mb-3">Kontakta oss</h2>
            <p className="text-muted-foreground text-lg">
              Har du frågor, vill boka en demo eller bara veta mer? Fyll i formuläret så återkommer vi.
            </p>
          </motion.div>

          <motion.form
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={1}
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const fd = new FormData(form);
              const name = fd.get('name') as string;
              const email = fd.get('email') as string;
              const phone = fd.get('phone') as string;
              const message = fd.get('message') as string;

              if (!name || !email || !message) {
                toast.error('Fyll i alla obligatoriska fält');
                return;
              }

              setSubmitting(true);
              try {
                const { error } = await supabase.functions.invoke('send-email', {
                  body: {
                    templateName: 'contact-message',
                    templateData: { name, email, phone, message },
                  },
                });
                if (error) throw error;
                toast.success('Tack! Vi har mottagit ditt meddelande och återkommer så snart vi kan.');
                form.reset();
              } catch (err) {
                console.error('[contact-form]', err);
                toast.error('Kunde inte skicka meddelandet. Försök igen eller maila oss direkt.');
              } finally {
                setSubmitting(false);
              }
            }}
            className="space-y-5 bg-background rounded-[24px] p-6 md:p-8 border border-border shadow-sm"
          >
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label htmlFor="name">Namn *</Label>
                <Input id="name" name="name" placeholder="Ditt namn" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">E-post *</Label>
                <Input id="email" name="email" type="email" placeholder="din@epost.se" required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Telefon</Label>
              <Input id="phone" name="phone" type="tel" placeholder="070-123 45 67" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="message">Meddelande *</Label>
              <Textarea id="message" name="message" placeholder="Beskriv vad du vill veta mer om..." rows={5} required />
            </div>
            <Button type="submit" size="lg" className="w-full gap-2" disabled={submitting}>
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {submitting ? 'Skickar...' : 'Skicka meddelande'}
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              Du kan också nå oss direkt på <a href="mailto:info@auroramedia.se" className="text-primary hover:underline">info@auroramedia.se</a>
            </p>
          </motion.form>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16">
        <div className="max-w-3xl mx-auto px-4 text-center space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold">Redo att komma igång?</h2>
          <p className="text-muted-foreground text-lg">Prova Aurora Transport gratis i {TRIAL_DAYS} dagar.</p>
          <Button asChild size="lg">
            <Link to="/register">Kom igång gratis</Link>
          </Button>
          <p className="text-sm text-muted-foreground">
            Aurora Media AB · Org.nr 559272-0220 · Sverige
          </p>
        </div>
      </section>

      {/* Footer */}
      </main>
      <MarketingFooter />
    </div>
  );
}
