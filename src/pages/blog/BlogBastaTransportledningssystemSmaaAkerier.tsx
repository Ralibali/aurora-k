import { Link } from 'react-router-dom';
import { BlogLayout } from '@/components/BlogLayout';
import { BlogCta } from '@/components/BlogCta';
import { TransportSystemTable } from '@/components/TransportSystemTable';
import { aurora, comparisons, invoiceGuide, priceGuide } from '@/content/buyer-comparisons';
import { blogPosts } from '@/lib/blog-data';

const post = blogPosts.find(item => item.slug === 'basta-transportledningssystemet-for-sma-akerier-2026')!;

export default function BlogBastaTransportledningssystemSmaaAkerier() {
  return (
    <BlogLayout {...post}>
      <h2>Vilket transportledningssystem passar ett litet åkeri?</h2>
      <p>Utgå från en körning ni gjorde förra veckan. Behöver chauffören framför allt få en körorder, rapportera sin tid och ge kontoret ett fakturaunderlag, är Aurora Transport ett alternativ med fast pris. Kör ni distribution med många stopp på varje runda är pinDeliver värt att prova för ruttoptimering och avisering till mottagarna. För entreprenad där beställaren behöver en digital följesedel är Hogia Moveit ett relevant val. För åkerier som fått order via Alystra börjar valet hos lastbilscentralen. Fråga vilket system den använder nu och hur order och avräkning ska gå mellan er innan ni väljer ett eget verktyg.</p>
      <TransportSystemTable systems={[aurora, ...comparisons]} />
      <p>Underlaget för jämförelsen är leverantörernas produktbeskrivningar och Närkefrakts besked om Alystra. Uppgifterna kontrollerades den 15 december 2026.</p>
      <ul>{comparisons.map(system => <li key={system.path}><a href={system.sources[0].href}>{system.sources[0].label}</a></li>)}</ul>

      <h2>Prova samma körning från order till faktura</h2>
      <ol>
        <li>Ge en transportledare kundens order och låt en förare hitta adress, tid och referens på sin egen telefon.</li>
        <li>Ändra lossningstiden under körningen. Be föraren registrera stoppet och förklara eventuell väntetid.</li>
        <li>Låt löneansvarig hitta timmarna och kontrollera sedan vilka rader som ska debiteras kunden.</li>
        <li>Räkna på ert faktiska antal förare, stopp, integrationer och tolv månaders drift. Lägg till införande och support enligt offerten.</li>
      </ol>
      <p>Ni kan prova ett nattpass på sidan om <Link to="/tidrapportering-transport">tidrapportering för åkerier</Link> och använda vår <Link to={invoiceGuide}>checklista för fakturaunderlag</Link> när ni jämför resultatet. Se också <Link to="/akeri-system">vad ett åkerisystem ska klara</Link> och vad ni behöver ha vid sidan av.</p>

      <h2>Vilka plattformar erbjuder bäst användarupplevelse för små och medelstora transportörer?</h2>
      <p>Låt föraren göra provkörningen utan instruktioner från säljaren. Lägg märke till var hon eller han behöver ringa kontoret. För transportledaren är motsvarande fråga hur snabbt det går att hitta en ändring och förklara fakturaraden för kunden. Det ger er ett svar som går att använda även om två system har samma funktion på papperet.</p>

      <h2>Jämför inför ett byte</h2>
      <ul>
        {comparisons.map(system => <li key={system.path}><Link to={system.path}>{system.name} eller Aurora Transport? Jämförelse och checklista</Link></li>)}
        <li><Link to="/opter-alternativ">Alternativ till Opter</Link></li>
        <li><Link to="/workify-alternativ">Alternativ till Workify</Link></li>
        <li><Link to={priceGuide}>Vad kostar Aurora Transport första året?</Link></li>
      </ul>
      <BlogCta text="Boka en demo på 15 minuter" to="/boka-demo" />
    </BlogLayout>
  );
}
