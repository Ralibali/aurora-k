import { Link } from 'react-router-dom';
import { MarketingFaq } from '@/components/MarketingFaq';
import { MarketingFooter, MarketingHeader } from '@/components/MarketingChrome';
import { FreightTemplateForm } from '@/features/freight-templates/FreightTemplateForm';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { usePageMeta } from '@/lib/use-page-meta';

const canonical = 'https://auroratransport.se/fraktsedel-mall';
const law = 'https://data.riksdagen.se/dokument/sfs-1974-610.html';
const link = 'font-medium text-foreground underline underline-offset-4';
const heading = 'text-2xl font-bold tracking-tight text-foreground sm:text-3xl';

const required = [
  ['Avsändare', 'Namn och adress', 'Exempelbygg AB, Terminalgatan 4, Norrköping'],
  ['Fraktförare', 'Åkeriets namn och adress', 'Exempelåkeriet AB, Industrigatan 8, Linköping'],
  ['Mottagning och mål', 'Ort och dag då föraren tar emot godset, och bestämmelseort', 'Norrköping 4 mars, till Linköping'],
  ['Mottagare', 'Namn och adress', 'Exempelverkstad AB, Verkstadsgatan 12, Linköping'],
  ['Kollin', 'Antal, märken och nummer, eller en annan beskrivning av godset', '6 pallar, märkta 7715-1 till 7715-6'],
  ['Farligt gods', 'Vedertagen benämning och de försiktighetsmått som behövs', 'Nej'],
];

const faqs = [
  { q: 'Måste vi ha en fraktsedel inom Sverige?', a: 'Inte alltid. Avsändaren och fraktföraren har var för sig rätt att begära en, om det inte är till avsevärt besvär för den andra eller strider mot vad som är brukligt. Källa: 7 § lagen om inrikes vägtransport.' },
  { q: 'Vem skriver under fraktsedeln?', a: 'Fraktföraren ska skriva under. Underskriften får vara tryckt eller en stämpel. Avsändaren ska få fraktsedeln när åkeriet tar emot godset. Mallen har även plats för avsändarens och mottagarens underskrift. Källa: 8 §.' },
  { q: 'Vad är ett förbehåll?', a: 'En anteckning om att något inte stämmer eller inte går att kontrollera, till exempel en trasig pall eller fel antal. Skriv också skälet. Utan förbehåll antas godset ha varit i gott synligt skick och antalet ha stämt, om inget annat visas. Källa: 12 och 13 §§.' },
  { q: 'Får fraktsedeln vara digital?', a: 'Ja, om avsändaren och fraktföraren är överens. Fraktföraren ska då använda en avancerad elektronisk underskrift eller stämpel. En signatur med fingret på skärmen räcker inte av sig själv. Källa: 8 a §.' },
  { q: 'Kan jag använda mallen utomlands?', a: 'Nej, använd en CMR-fraktsedel. Internationella vägtransporter har egna regler. Mallen räcker inte heller som transporthandling för farligt gods.' },
];

export default function FraktsedelMallPage() {
  usePageMeta({
    title: 'Fraktsedel mall: fyll i och ladda ner PDF gratis',
    description: 'Gratis mall för inrikes fraktsedel. Fyll i den här eller skriv ut den tom. Se vad lagen kräver, vem som skriver under och hur du skriver ett förbehåll.',
    canonical,
  });
  useBreadcrumbJsonLd([{ name: 'Hem', url: 'https://auroratransport.se/' }, { name: 'Fraktsedel mall', url: canonical }]);
  return (
    <div className="marketing-page marketing-detail">
      <MarketingHeader />
      <main id="main-content" className="marketing-container pb-20 leading-7 text-muted-foreground">
        <section className="max-w-3xl pb-8 pt-16 md:pt-24">
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">Fraktsedel: gratis mall för inrikes transport</h1>
          <p className="mt-5 text-lg leading-8">Fyll i mallen och ladda ner fraktsedeln som PDF, eller skriv ut den tom. Den har fält för allt som lagen om inrikes vägtransport kräver. Du behöver inget konto.</p>
        </section>
        <section id="mall" aria-label="Mall för fraktsedel" className="max-w-4xl scroll-mt-24"><FreightTemplateForm kind="fraktsedel" /></section>

        <section className="max-w-3xl pt-14">
          <h2 className={heading}>Vad ska stå på en fraktsedel?</h2>
          <p className="mt-4">De här uppgifterna ska finnas med enligt 9 § <a className={link} href={law}>lagen (1974:610) om inrikes vägtransport</a>.</p>
          <dl className="mt-5">
            {required.map(([name, rule, example]) => (
              <div key={name} className="border-t border-border py-4 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-4">
                <dt className="font-semibold text-foreground">{name}</dt>
                <dd>{rule}.<span className="block text-sm">Exempel: {example}</span></dd>
              </div>
            ))}
          </dl>
          <p className="mt-4">Avsändaren eller fraktföraren kan också begära att ni skriver in bruttovikt, godsets art, kostnader, avtalad tid och förbud mot omlastning. Det står i 10 §. Exemplen är påhittade. Vi läste lagen den 28 december 2026.</p>
        </section>

        <section className="max-w-3xl pt-14">
          <h2 className={heading}>Så fyller ni i fraktsedeln</h2>
          <ol className="mt-5 list-decimal space-y-3 pl-5">
            <li><strong className="text-foreground">Avsändaren lämnar uppgifterna.</strong> Avsändaren svarar för skada och kostnad om de är fel eller ofullständiga.</li>
            <li><strong className="text-foreground">Föraren kontrollerar godset.</strong> Räkna kollin, jämför märkningen och titta efter synliga skador.</li>
            <li><strong className="text-foreground">Skriv förbehåll före avfärd.</strong> Till exempel: ”Pall 7715-3 har trasig plast på ena sidan.”</li>
            <li><strong className="text-foreground">Skriv under och lämna ett exemplar.</strong> Avsändaren ska ha fraktsedeln när åkeriet tar emot godset.</li>
            <li><strong className="text-foreground">Låt mottagaren kvittera.</strong> Spara exemplaret tillsammans med uppdraget, så hittar ni det om kunden frågar.</li>
          </ol>
        </section>

        <section className="max-w-3xl pt-14">
          <h2 className={heading}>Fraktsedel, följesedel eller körorder?</h2>
          <p className="mt-4">Fraktsedeln hör till avtalet om transporten och visar att åkeriet har tagit emot godset. <Link className={link} to="/foljesedel-mall">Följesedeln</Link> beskriver vad mottagaren får. <Link className={link} to="/kororder-app">Körordern</Link> talar om för föraren vad som ska göras.</p>
          <p className="mt-4">Skriver ni samma adresser flera gånger om dagen? I Aurora Transport skapar kontoret en fraktsedel som PDF från uppdraget. Adresser, gods och referens följer med. Se <Link className={link} to="/akeri-system">vad som ingår i åkerisystemet</Link>.</p>
        </section>

        <section className="max-w-3xl pt-14">
          <h2 className={`${heading} mb-6`}>Vanliga frågor om fraktsedel</h2>
          <MarketingFaq items={faqs} />
          <p className="mt-6 text-sm">Mallen är en hjälp, inte juridisk rådgivning. Kontrollera vad ert avtal kräver.</p>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
