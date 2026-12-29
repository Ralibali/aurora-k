import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { MarketingFaq } from '@/components/MarketingFaq';
import { MarketingFooter, MarketingHeader } from '@/components/MarketingChrome';
import { MarketingOffer } from '@/components/MarketingOffer';
import { ProductScreenshot } from '@/components/ProductScreenshot';
import { priceGuide } from '@/content/buyer-comparisons';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { SUBSCRIPTION_PRICE } from '@/lib/transport-pricing';
import { usePageMeta } from '@/lib/use-page-meta';

const canonical = 'https://auroratransport.se/program-containeruthyrning';
const link = 'font-medium text-foreground underline underline-offset-4';
const heading = 'text-2xl font-bold tracking-tight text-foreground sm:text-3xl';

const included = [
  ['Register', 'Nummer, typ, volym, plats, kund, projektnummer och anteckning för varje container.'],
  ['Status', 'Ute hos kund, på bilen, på gården eller ur drift.'],
  ['Dagar på plats', 'Listan visar hur länge varje container har stått där. Sortera så att de som stått längst kommer först.'],
  ['Dygnshyra', 'Systemet räknar dygnen, drar av fria dygn och föreslår rader till fakturan. Ni granskar beloppet innan ni sparar.'],
  ['Historik', 'Varje flytt sparas med tid, plats och namn. Ingen kan ändra den i efterhand.'],
  ['QR-etiketter', 'Skriv ut dem själva från systemet, sex på varje A4-ark.'],
  ['Uppdrag', 'Boka utsättning, byte eller hämtning. Föraren går från uppdraget till rätt container, med kund och adress ifyllda.'],
];

const missing = [
  'Det finns ingen karta med alla containrar samtidigt. Varje container har en egen kartlänk.',
  'Föraren behöver täckning för att spara en flytt.',
];

const faqs = [
  { q: 'Behöver vi GPS på containrarna?', a: 'Nej. Platsen sparas när föraren lämnar containern, med adress eller mobilens position. Flyttar någon annan containern utan att säga till syns det inte. För stöldskydd behöver ni en GPS-sändare.' },
  { q: 'Hur räknas hyran?', a: 'Ett dygn är en natt. Ställs containern ut på måndag och hämtas på fredag blir det fyra dygn. Ni sätter ett pris för varje typ av container. En kund kan ha eget pris och fria dygn. Står containern kvar länge fakturerar ni till exempel varje månadsskifte, och samma dygn kan inte faktureras två gånger.' },
  { q: 'Hur fungerar QR-koden?', a: 'Föraren riktar mobilens kamera mot etiketten och öppnar länken. Då visas containern. Bara den som är inloggad i ert företag ser uppgifterna.' },
  { q: 'Vad händer om etiketten går sönder?', a: 'Föraren söker på containerns nummer i stället. Kontoret kan skriva ut en ny etikett med samma kod.' },
  { q: 'Hur lägger vi in containrarna vi redan har?', a: 'Skriv första numret och antalet, till exempel C-001 och 100, så läggs alla till på en gång. Ni kan också klistra in en lista. Därefter anger ni plats för dem som står ute.' },
  { q: 'Måste förarna ladda ner en app?', a: 'Nej. Allt fungerar i mobilens webbläsare. Föraren kan lägga en genväg på hemskärmen.' },
  { q: 'Kan flera på kontoret logga in?', a: 'Ja. Ägaren bjuder in kollegor med e-post och alla får en egen inloggning. I historiken syns vem som gjorde vad. Alla på kontoret har samma behörighet.' },
  { q: 'Fungerar det för flak och sjöcontainrar?', a: 'Ja, för allt som har ett nummer och flyttas mellan kunder, till exempel lastväxlarflak, liftdumprar och förrådscontainrar. Systemet spårar inte containrar på fartyg.' },
  { q: 'Vad kostar det?', a: `Containrarna ingår i Aurora Transport. ${SUBSCRIPTION_PRICE} Alla förare ingår och det finns ingen bindningstid.` },
];

export default function ContaineruthyrningPage() {
  usePageMeta({
    title: 'Program för containeruthyrning med QR-kod | Aurora',
    description: 'Se var varje container står, vem som har den och hur länge. Föraren skannar en QR-kod och väljer hämta eller lämna. Ingen GPS på containern behövs.',
    canonical,
  });
  useBreadcrumbJsonLd(useMemo(() => [
    { name: 'Hem', url: 'https://auroratransport.se/' },
    { name: 'Program för containeruthyrning', url: canonical },
  ], []));

  return (
    <div className="marketing-page marketing-detail">
      <MarketingHeader />
      <main id="main-content">
        <section className="marketing-container pb-10 pt-16 md:pt-24">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">Program för containeruthyrning</h1>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">Se var varje container står, vilken kund som har den och hur länge den har stått där. Föraren skannar en QR-kod med mobilen och väljer Hämta eller Lämna hos kund. Ni behöver ingen GPS på containrarna.</p>
            <MarketingOffer />
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button size="lg" asChild className="h-12 px-6"><Link to="/register">Starta gratis provperiod</Link></Button>
              <Button size="lg" variant="outline" asChild className="h-12 px-6"><Link to="/boka-demo">Boka 15 min demo</Link></Button>
            </div>
          </div>
        </section>

        <div className="marketing-container"><ProductScreenshot view="containers" embedded /></div>

        <section className="marketing-container py-14">
          <div className="max-w-3xl leading-7 text-muted-foreground">
            <h2 className={heading}>Från gården till kunden och tillbaka</h2>
            <p className="mt-4">Vi följer en påhittad container, C-024, som ska till ett bygge i Linköping.</p>
            <ol className="mt-5 list-decimal space-y-4 pl-5">
              <li><strong className="text-foreground">Kontoret bokar utsättningen.</strong> Uppdraget får kund, adress och containernummer.</li>
              <li><strong className="text-foreground">Föraren lämnar containern.</strong> Hen öppnar uppdraget eller skannar etiketten, väljer Lämna hos kund och sparar. En anteckning som "bakom garaget" hjälper den som hämtar.</li>
              <li><strong className="text-foreground">Kunden ringer om sin container.</strong> Kontoret söker på kundens namn och ser adressen, projektnumret och att den stått där i 20 dagar.</li>
              <li><strong className="text-foreground">En annan förare hämtar.</strong> Hen skannar koden och väljer Hämta. Containern ligger nu under På bilen.</li>
              <li><strong className="text-foreground">Den ställs på gården.</strong> C-024 är ledig igen. Hyran är färdig att granska och historiken visar vem som gjorde vad, och när.</li>
            </ol>
          </div>
        </section>

        <div className="marketing-container"><ProductScreenshot view="container" embedded /></div>

        <section id="ingar" className="mt-14 scroll-mt-24 border-y border-border bg-card py-14">
          <div className="marketing-container">
            <h2 className={heading}>Det här ingår</h2>
            <dl className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {included.map(([name, text]) => (
                <div key={name} className="rounded-[24px] border border-border bg-background p-6 leading-7">
                  <dt className="text-lg font-semibold text-foreground">{name}</dt>
                  <dd className="mt-2 text-muted-foreground">{text}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-10 max-w-3xl leading-7 text-muted-foreground">
              <h3 className="text-lg font-semibold text-foreground">Det här gör systemet inte i dag</h3>
              <ul className="mt-3 list-disc space-y-2 pl-5">{missing.map(text => <li key={text}>{text}</li>)}</ul>
            </div>
          </div>
        </section>

        <section className="marketing-container py-14">
          <div className="max-w-3xl leading-7 text-muted-foreground">
            <h2 className={heading}>Kom igång med de containrar ni har</h2>
            <ol className="mt-5 list-decimal space-y-3 pl-5">
              <li>Skriv in nummerserien. Hundra containrar läggs till på en gång.</li>
              <li>Skriv ut etiketterna. Plasta in dem eller använd väderhärdiga ark, och sätt dem där föraren kommer åt.</li>
              <li>Ange plats för dem som står ute. Resten börjar på gården.</li>
              <li>Bjud in förarna och låt en av dem flytta en container på prov.</li>
            </ol>
          </div>
        </section>

        <section id="pris" className="marketing-container scroll-mt-24 pb-14">
          <div className="max-w-3xl leading-7 text-muted-foreground">
            <h2 className={heading}>Vad kostar det?</h2>
            <p className="mt-4">Containrarna ingår i Aurora Transport, utan avgift per container. {SUBSCRIPTION_PRICE} Alla förare ingår.</p>
            <p className="mt-4">I samma pris får ni <Link className={link} to="/kororder-app">körorder i mobilen</Link>, <Link className={link} to="/transportplanering">planering av förare och bilar</Link> och <Link className={link} to="/tidrapportering-transport">tidrapporter</Link>. <Link className={link} to={priceGuide}>Se hela priset</Link>.</p>
          </div>
        </section>

        <section className="marketing-container pb-14">
          <h2 className={heading}>Vanliga frågor</h2>
          <div className="mt-6 max-w-3xl"><MarketingFaq items={faqs} /></div>
        </section>

        <section className="marketing-container pb-20">
          <div className="max-w-3xl">
            <h2 className={heading}>Prova med era egna nummer</h2>
            <p className="mt-4 leading-7 text-muted-foreground">Lägg in containrarna och skriv ut en etikett. Då ser ni snabbt om det passar er.</p>
            <Button size="lg" asChild className="mt-6 h-12 px-6"><Link to="/register">Skapa ditt konto nu</Link></Button>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
