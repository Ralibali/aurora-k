import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';
import { Link } from 'react-router-dom';
import { ShiftExample } from '@/components/ShiftExample';
import { buyerGuide, invoiceGuide, priceGuide } from '@/content/buyer-comparisons';
import { usePageMeta } from '@/lib/use-page-meta';
import { useJsonLd } from '@/lib/use-json-ld';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';

const canonical = 'https://auroratransport.se/tidrapportering-transport';
const faqs = [
  { q: 'Kan chauffören se sin tidrapport i mobilen?', a: 'Ja. I förarvyn visar Tidrapport slutförda uppdrag för veckan eller månaden. Om åkeriet har aktiverat visning av totaltimmar ser föraren också tiden per uppdrag och summan för perioden.' },
  { q: 'Hur får löneansvarig ut tiderna?', a: 'I OB & traktamente väljer ni månad och förare. Löneunderlaget går att exportera till CSV för avstämning eller till PAXml 2.2 för lönesystem som stöder formatet.' },
  { q: 'Blir all rapporterad tid fakturerbar?', a: 'Kundens avtal avgör vad ni får debitera. Kontrollera timpris eller fast pris, beställda tillägg och eventuella avvikelser innan fakturan skapas.' },
];

const screenshots = [
  { file: 'uppdrag', alt: 'Förarvyn med nästa körning, adresser och knappen för att öppna uppdraget.', caption: 'Föraren väljer dagens körning.' },
  { file: 'starta-korning', alt: 'Öppet uppdrag i chaufförsappen med knappen Starta körning.', caption: 'Starten registreras på rätt uppdrag.' },
  { file: 'tidrapport', alt: 'Tidrapport med veckans och månadens timmar och en lista över slutförda uppdrag.', caption: 'Veckans tider samlas i Tidrapport.' },
];
const heading = 'mb-3 text-2xl font-semibold tracking-tight sm:text-3xl';
const link = 'font-medium underline underline-offset-4';

export default function TidrapporteringTransportPage() {
  usePageMeta({
    title: 'Tidrapportering för åkerier i mobilen | Aurora Transport',
    description: 'Se hur chauffören tidrapporterar i mobilen. Räkna ut timmar efter rast, även över midnatt, och se resultatet i timmar, minuter och decimaltimmar.',
    canonical,
    ogImage: 'https://auroratransport.se/og-image.png',
  });
  useBreadcrumbJsonLd([{ name: 'Hem', url: 'https://auroratransport.se/' }, { name: 'Tidrapportering för åkerier', url: canonical }]);
  useJsonLd('time-report-faq', {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  });

  return (
    <div className="marketing-page marketing-detail">
      <MarketingHeader />
      <main id="main-content" className="mx-auto max-w-5xl px-5 pb-16">
        <section className="max-w-3xl py-12 sm:py-16">
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">Tidrapportering för åkerier</h1>
          <p className="mt-5 text-lg leading-8">Chauffören öppnar sin körorder i mobilen och registrerar när körningen börjar och slutar. Åkeriet får tiderna samlade per förare och uppdrag som grund för löneunderlag och fakturaunderlag.</p>
          <div className="mt-6 flex flex-wrap items-center gap-5">
            <Link to="/boka-demo" className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">Boka en demo på 15 minuter</Link>
            <a className={link} href="#rakna-timmar">Räkna ut timmar efter rast</a>
            <a className={link} href="#pris">Se priset</a>
          </div>
        </section>

        <section className="border-t py-8">
          <h2 className={heading}>Hur tidrapporterar chaufförer i mobilen?</h2>
          <p className="max-w-3xl leading-7">Under Mina uppdrag väljer chauffören en körning och trycker på Starta körning när arbetet börjar. Vid avslut sparas sluttiden på samma uppdrag. I Tidrapport listas slutförda uppdrag per vecka eller månad. Om åkeriet har aktiverat visning av totaltimmar ser föraren också tiden per uppdrag och summan för perioden.</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            {screenshots.map(shot => (
              <figure key={shot.file} className="mx-auto w-full max-w-72">
                <img className="h-auto w-full rounded-2xl border shadow-sm" src={'/images/tidrapport/' + shot.file + '.webp'} width="780" height="1520" loading="lazy" decoding="async" alt={shot.alt} />
                <figcaption className="mt-3 text-sm font-medium">{shot.caption}</figcaption>
              </figure>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Skärmbilder från chaufförsappen med exempeluppdrag.</p>
        </section>
        <div className="max-w-3xl space-y-10 pt-6 leading-7">
          <section>
            <h2 className={heading}>Vad är det bästa tidrapporteringssystemet för transport?</h2>
            <p>Välj efter vad som ska hända med tiderna. En fristående tidapp kan räcka om ni bara behöver ett löneunderlag. Aurora passar när en rapporterad körning också ska gå att hitta på kundens fakturaunderlag. Har ni många leveransstopp eller entreprenadorder, jämför även pinDeliver och Hogia Moveit med en av era egna körningar.</p>
            <Link className={link} to={buyerGuide}>Jämför systemen för små åkerier</Link>
          </section>
          <section id="rakna-timmar" className="scroll-mt-24">
            <h2 className={heading}>Räkna ut timmar efter rast, även över midnatt</h2>
            <p>Appen visar tiden mellan uppdragets start och stopp. Anteckna när en rast eller väntan började och slutade i förarkommentaren så att kontoret kan stämma av den. För ett nattpass behöver både startdatum och slutdatum följa med underlaget.</p>
            <ShiftExample />
            <p className="mt-4"><strong>Exempel på en tidrapport.</strong> Från 22.00 till 02.00 går det fyra timmar. Med 30 minuters rast återstår 3 timmar och 30 minuter. Dela minuterna med 60 för att skriva tiden i decimalform. En halvtimme är 0,50 timmar, så hela passet efter rast blir 3,50 timmar.</p>
            <p className="mt-4">Se hur ni <Link className={link} to="/blogg/dokumentera-vantetid-transportuppdrag">dokumenterar väntetid</Link> och <Link className={link} to="/blogg/transportunderlag-pass-over-midnatt">skriver datum för pass över midnatt</Link>.</p>
          </section>
          <section>
            <h2 className={heading}>Hur hanteras kollektivavtal, OB och övertid?</h2>
            <p>Åkeriet ställer in sina OB-tider och ersättningsnivåer. Löneansvarig stämmer av rasterna och bedömer eventuell övertid enligt avtalet som gäller för föraren. Ett långt uppdrag kan innehålla både rast och väntan, så dess längd räcker inte för att fastställa övertiden.</p>
          </section>
          <section>
            <h2 className={heading}>Från tidrapport till lön och faktura</h2>
            <p>Löneansvarig kan exportera förarens registrerade timmar och OB. Den som fakturerar går i stället igenom kundens utförda uppdrag, pris, tillägg och avvikelser. Ett uppdrag på fyra timmar kan exempelvis vara beställt till fast pris.</p>
            <Link className={link} to={invoiceGuide}>Se vad ett fakturaunderlag för transport ska innehålla</Link>
          </section>
          <section id="pris">
            <h2 className={heading}>Vad kostar det?</h2>
            <p><strong>449 kr per månad för hela åkeriet och 3 500 kr i engångsavgift för uppstart, exkl. moms.</strong> Alla förare ingår. För tolv månader blir det 8 888 kr inklusive uppstart, exkl. moms.</p>
            <Link className={link} to={priceGuide}>Se pris, villkor och vad som ingår</Link>
          </section>
          <section>
            <h2 className={heading}>Vanliga frågor</h2>
            {faqs.map(({ q, a }) => <details key={q} className="border-b py-3"><summary className="cursor-pointer font-semibold">{q}</summary><p className="pt-2">{a}</p></details>)}
          </section>
          <Link to="/boka-demo" className={link}>Boka en demo på 15 minuter</Link>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
