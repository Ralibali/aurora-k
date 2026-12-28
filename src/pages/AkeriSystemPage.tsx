import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { MarketingFaq } from '@/components/MarketingFaq';
import { MarketingFooter, MarketingHeader } from '@/components/MarketingChrome';
import { MarketingOffer } from '@/components/MarketingOffer';
import { PriceModelExample } from '@/components/PriceModelExample';
import { ProductScreenshot } from '@/components/ProductScreenshot';
import { buyerGuide, invoiceGuide, priceGuide } from '@/content/buyer-comparisons';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { SUBSCRIPTION_PRICE } from '@/lib/transport-pricing';
import { usePageMeta } from '@/lib/use-page-meta';

const canonical = 'https://auroratransport.se/akeri-system';
const link = 'font-medium text-foreground underline underline-offset-4';
const heading = 'text-2xl font-bold tracking-tight text-foreground sm:text-3xl';

const scope = [
  ['Planering', 'Uppdrag, förare och fordon i en kalender', 'Vikt, mått och behörighet kontrollerar trafikledaren'],
  ['Körorder', 'Adresser, tider och instruktioner i förarens mobil', 'ADR-handlingar'],
  ['Leveransbevis', 'Foto, namn och signatur på uppdraget', 'Fraktsedel när avtalet kräver en sådan'],
  ['Tid och lön', 'Start och stopp per uppdrag, OB och traktamente, export till CSV och PAXml 2.2', 'Färdskrivare, kör- och vilotider och själva löneprogrammet'],
  ['Faktura', 'Granskning av tid, pris och tillägg, export till CSV', 'Bokföring. Fakturautkast i Fortnox kräver att kopplingen är konfigurerad'],
];

const faqs = [
  { q: 'Vad är ett åkerisystem?', a: 'Ett åkerisystem är ett program där åkeriet samlar körorder, förare, fordon, tider och fakturaunderlag. Kontoret planerar körningarna och föraren får dem i mobilen.' },
  { q: 'Är åkerisystem och transportledningssystem samma sak?', a: 'Orden används ofta om samma slags program. Transportledningssystem, eller TMS, används också om system för speditörer och varuägare som köper transporter. Ett åkerisystem utgår från åkeriets egna bilar och förare.' },
  { q: 'Passar Aurora Transport ett åkeri med en eller två bilar?', a: 'Ja, om någon annan än föraren planerar eller fakturerar. Kör du ensam och har få kunder kan ett kalkylblad räcka. Priset är detsamma för två förare som för tjugo.' },
  { q: 'Behöver förarna ladda ner en app?', a: 'Nej. Föraren loggar in i mobilens webbläsare och kan lägga genvägen på hemskärmen.' },
  { q: 'Kan vi använda åkerisystemet med Fortnox?', a: 'Aurora kan skapa ett fakturautkast i Fortnox när kopplingen är konfigurerad för ert företag. Fråga oss om tillgänglighet innan ni börjar. Annars exporterar ni fakturaunderlaget som CSV.' },
  { q: 'Ersätter systemet färdskrivaren?', a: 'Nej. Aurora sparar start och stopp för varje uppdrag. Kör- och vilotider följer ni i färdskrivaren och det system ni använder för den.' },
  { q: 'Finns det bindningstid?', a: 'Nej. Ni betalar per månad och kan säga upp till periodens slut.' },
];

export default function AkeriSystemPage() {
  usePageMeta({
    title: 'Åkerisystem för små åkerier: funktioner och pris',
    description: `Se vad ett åkerisystem ska klara, följ en order till faktura och räkna på priset. Aurora: ${SUBSCRIPTION_PRICE}`,
    canonical,
  });
  useBreadcrumbJsonLd(useMemo(() => [
    { name: 'Hem', url: 'https://auroratransport.se/' },
    { name: 'Åkerisystem', url: canonical },
  ], []));

  return (
    <div className="marketing-page marketing-detail">
      <MarketingHeader />
      <main id="main-content">
        <section className="marketing-container pb-10 pt-16 md:pt-24">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">Åkerisystem för små åkerier</h1>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">Ett åkerisystem samlar körorder, förare, tider och fakturaunderlag på ett ställe. I Aurora Transport planerar kontoret körningen, föraren får den i mobilen och tiderna följer med till fakturan.</p>
            <MarketingOffer />
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button size="lg" asChild className="h-12 px-6"><Link to="/register">Starta gratis provperiod</Link></Button>
              <Button size="lg" variant="outline" asChild className="h-12 px-6"><Link to="/boka-demo">Boka 15 min demo</Link></Button>
            </div>
            <p className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
              <a className={link} href="#ingar">Vad som ingår</a>
              <a className={link} href="#pris">Räkna på priset</a>
              <a className={link} href="#valja">Så väljer ni</a>
            </p>
          </div>
        </section>

        <div className="marketing-container"><ProductScreenshot view="calendar" embedded /></div>

        <section className="marketing-container py-14">
          <div className="max-w-3xl leading-7 text-muted-foreground">
            <h2 className={heading}>Så går en order genom åkerisystemet</h2>
            <p className="mt-4">Vi följer en påhittad order: sex pallar från Norrköping till Linköping, med lossning senast klockan 10.</p>
            <ol className="mt-5 list-decimal space-y-4 pl-5">
              <li><strong className="text-foreground">Ordern kommer in.</strong> Kontoret lägger in kund, referens, adresser, gods och tid. Kunden kan också skicka en förfrågan i kundportalen.</li>
              <li><strong className="text-foreground">Trafikledaren väljer förare.</strong> <Link className={link} to="/transportplanering">I planeringen</Link> syns vem som är ledig och vilka uppdrag som saknar förare.</li>
              <li><strong className="text-foreground">Föraren kör.</strong> <Link className={link} to="/kororder-app">Körordern i mobilen</Link> visar adress och instruktioner. Föraren trycker på start och stopp, tar foto och låter mottagaren signera.</li>
              <li><strong className="text-foreground">Kunden ringer om väntetiden.</strong> Föraren har skrivit en kommentar på uppdraget, så kontoret ser vad som hände.</li>
              <li><strong className="text-foreground">Kontoret stämmer av.</strong> Tid, pris och tillägg ligger på samma uppdrag. Saknas underskriften hamnar körningen under Att granska. <Link className={link} to={invoiceGuide}>Se vad fakturaunderlaget ska innehålla</Link>.</li>
            </ol>
          </div>
        </section>

        <section id="ingar" className="scroll-mt-24 border-y border-border bg-card py-14">
          <div className="marketing-container">
            <div className="max-w-3xl">
              <h2 className={heading}>Vad ingår i Aurora, och vad behöver ni ha vid sidan av?</h2>
              <p className="mt-4 leading-7 text-muted-foreground">Inget åkerisystem gör allt. Be varje leverantör om samma lista innan ni jämför pris.</p>
            </div>
            <dl className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {scope.map(([area, included, separate]) => (
                <div key={area} className="rounded-[24px] border border-border bg-background p-6 leading-7">
                  <dt className="text-lg font-semibold text-foreground">{area}</dt>
                  <dd className="mt-3"><span className="block text-sm text-muted-foreground">I Aurora</span>{included}</dd>
                  <dd className="mt-3 border-t border-border pt-3"><span className="block text-sm text-muted-foreground">Vid sidan av</span>{separate}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 leading-7 text-muted-foreground">Ställer ni ut containrar? <Link className={link} to="/program-containeruthyrning">Se hur ni håller reda på var de står</Link>.</p>
            <p className="mt-3 leading-7 text-muted-foreground">Läs mer om <Link className={link} to="/tidrapportering-transport">tidrapportering för förare</Link>, <Link className={link} to="/digital-foljesedel">digital följesedel</Link> och <Link className={link} to="/fortnox">fakturautkast i Fortnox</Link>.</p>
          </div>
        </section>

        <section id="pris" className="marketing-container scroll-mt-24 py-14">
          <div className="max-w-3xl leading-7 text-muted-foreground">
            <h2 className={heading}>Vad kostar ett åkerisystem?</h2>
            <p className="mt-4">Vissa leverantörer tar betalt per användare, andra per företag eller modul. Med pris per användare stiger kostnaden när ni tar in extra förare. Aurora kostar {SUBSCRIPTION_PRICE} Alla förare ingår.</p>
            <PriceModelExample />
            <p className="mt-5"><Link className={link} to={priceGuide}>Se vad som ingår i priset och vad år två kostar</Link></p>
          </div>
        </section>

        <section id="valja" className="marketing-container scroll-mt-24 pb-14">
          <div className="max-w-3xl leading-7 text-muted-foreground">
            <h2 className={heading}>Så väljer ni åkerisystem</h2>
            <ol className="mt-5 list-decimal space-y-3 pl-5">
              <li><strong className="text-foreground">Ta en körning från förra veckan.</strong> Lägg in den i varje system ni provar.</li>
              <li><strong className="text-foreground">Låt en förare göra sin del utan hjälp.</strong> Notera var hen behöver ringa kontoret.</li>
              <li><strong className="text-foreground">Ändra lossningstiden mitt i körningen.</strong> Kontrollera att föraren ser den nya tiden.</li>
              <li><strong className="text-foreground">Ta fram löneunderlaget och fakturaunderlaget.</strong> Jämför dem med vad ni faktiskt skickade.</li>
              <li><strong className="text-foreground">Fråga hur ni får ut era uppgifter om ni slutar.</strong> Be om svaret skriftligt.</li>
            </ol>
            <p className="mt-5"><Link className={link} to={buyerGuide}>Jämför fyra system för små åkerier</Link> eller läs <Link className={link} to="/transportledningssystem">vad ett transportledningssystem är</Link>.</p>
          </div>
        </section>

        <section className="marketing-container pb-14">
          <h2 className={heading}>Vanliga frågor om åkerisystem</h2>
          <div className="mt-6 max-w-3xl"><MarketingFaq items={faqs} /></div>
        </section>

        <section className="marketing-container pb-20">
          <div className="max-w-3xl">
            <h2 className={heading}>Prova med en egen körning</h2>
            <p className="mt-4 leading-7 text-muted-foreground">Lägg in ett uppdrag, bjud in en förare och följ körningen till fakturaunderlaget.</p>
            <Button size="lg" asChild className="mt-6 h-12 px-6"><Link to="/register">Skapa ditt konto nu</Link></Button>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
