import { Link } from 'react-router-dom';
import { MarketingFaq } from '@/components/MarketingFaq';
import { MarketingFooter, MarketingHeader } from '@/components/MarketingChrome';
import { FreightTemplateForm } from '@/features/freight-templates/FreightTemplateForm';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { usePageMeta } from '@/lib/use-page-meta';

const canonical = 'https://auroratransport.se/foljesedel-mall';
const link = 'font-medium text-foreground underline underline-offset-4';
const heading = 'text-2xl font-bold tracking-tight text-foreground sm:text-3xl';

const faqs = [
  { q: 'Vad är skillnaden mellan följesedel och faktura?', a: 'Följesedeln visar vad mottagaren har fått. Fakturan visar vad kunden ska betala. Följesedeln behöver därför inga priser.' },
  { q: 'Vad är skillnaden mellan följesedel och fraktsedel?', a: 'Följesedeln beskriver varorna i leveransen. Fraktsedeln hör till avtalet mellan avsändaren och åkeriet och visar att åkeriet har tagit emot godset.' },
  { q: 'Vem ska skriva under följesedeln?', a: 'Den som tar emot varorna. Be också om namnet i klartext, eftersom en signatur ofta är svår att läsa i efterhand.' },
  { q: 'Vad gör vi om något fattas?', a: 'Skriv vad som fattas under Avvikelser innan mottagaren skriver under. Ta gärna ett foto. Ska resten komma senare skriver ni det under Restnoterat.' },
  { q: 'Hur många exemplar behövs?', a: 'Två räcker ofta: ett till mottagaren och ett med underskrift till den som levererar. Fråga kunden om fler behöver ett.' },
];

const example = [
  ['4410', 'Gipsskiva 13 mm', '120 st', '3 pallar', '1 080'],
  ['2207', 'Stålregel 70 mm', '80 st', '2 buntar', '210'],
  ['9031', 'Skruv, kartong', '10 st', '1 kolli', '25'],
];

export default function FoljesedelMallPage() {
  usePageMeta({
    title: 'Följesedel mall: fyll i och ladda ner PDF gratis',
    description: 'Gratis mall för följesedel med rader för artikel, antal och vikt. Fyll i den här eller skriv ut den tom. Se ett exempel och hur du noterar avvikelser.',
    canonical,
  });
  useBreadcrumbJsonLd([{ name: 'Hem', url: 'https://auroratransport.se/' }, { name: 'Följesedel mall', url: canonical }]);
  return (
    <div className="marketing-page marketing-detail">
      <MarketingHeader />
      <main id="main-content" className="marketing-container pb-20 leading-7 text-muted-foreground">
        <section className="max-w-3xl pb-8 pt-16 md:pt-24">
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">Följesedel: gratis mall att fylla i</h1>
          <p className="mt-5 text-lg leading-8">Skriv vad ni levererar och ladda ner följesedeln som PDF, eller skriv ut mallen tom. Den har rader för varorna och plats för avvikelser och underskrift. Du behöver inget konto.</p>
        </section>
        <section id="mall" aria-label="Mall för följesedel" className="max-w-4xl scroll-mt-24"><FreightTemplateForm kind="foljesedel" /></section>

        <section className="max-w-3xl pt-14">
          <h2 className={heading}>Exempel på en ifylld följesedel</h2>
          <p className="mt-4">Exempelbygg AB skickar material till en byggplats. Kundens referens är projekt 7715. Uppgifterna är påhittade.</p>
          <dl className="mt-5">
            {example.map(([article, name, amount, packages, weight]) => (
              <div key={article} className="border-t border-border py-4 sm:grid sm:grid-cols-[14rem_1fr] sm:gap-4">
                <dt className="font-semibold text-foreground">{name}</dt>
                <dd>Artikel {article}, {amount}, {packages}, {weight} kg</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4"><strong className="text-foreground">Avvikelse:</strong> En av pallarna med gipsskivor har en skadad kant. Foto taget klockan 09.40.</p>
        </section>

        <section className="max-w-3xl pt-14">
          <h2 className={heading}>Gå igenom följesedeln vid lossningen</h2>
          <ol className="mt-5 list-decimal space-y-3 pl-5">
            <li>Räkna kollin tillsammans med mottagaren.</li>
            <li>Jämför märkningen med ordernumret och kundens referens.</li>
            <li>Titta efter skador innan plasten åker av.</li>
            <li>Skriv det som avviker på båda exemplaren.</li>
            <li>Låt mottagaren skriva datum, underskrift och namn i klartext.</li>
          </ol>
          <p className="mt-5">Är papperet redan borta? Följ guiden för <Link className={link} to="/blogg/saknat-leveransunderlag-transport">saknat leveransunderlag</Link>.</p>
        </section>

        <section className="max-w-3xl pt-14">
          <h2 className={heading}>När mallen inte räcker</h2>
          <p className="mt-4">Papper fungerar för enstaka leveranser. Med många leveranser om dagen tar det tid att samla in, tyda och leta. Med en <Link className={link} to="/digital-foljesedel">digital följesedel</Link> skriver mottagaren under i förarens mobil, och kontoret ser namn, tid och foto på uppdraget.</p>
          <p className="mt-4">Gäller det avtalet med åkeriet? Använd <Link className={link} to="/fraktsedel-mall">mallen för fraktsedel</Link>.</p>
        </section>

        <section className="max-w-3xl pt-14">
          <h2 className={`${heading} mb-6`}>Vanliga frågor om följesedel</h2>
          <MarketingFaq items={faqs} />
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
