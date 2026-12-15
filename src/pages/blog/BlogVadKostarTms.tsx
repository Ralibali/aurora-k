import { SUBSCRIPTION_PRICE, MONTHLY_FEE_SEK, SETUP_FEE_SEK, formatSek } from '@/lib/transport-pricing';
import { blogPosts } from '@/lib/blog-data';
import { Link } from 'react-router-dom';
import { BlogLayout } from '@/components/BlogLayout';
import { BlogCta } from '@/components/BlogCta';

const post = blogPosts.find(item => item.slug === 'vad-kostar-ett-transportledningssystem')!;

export default function BlogVadKostarTms() {
  return (
    <BlogLayout {...post}>
      <p>Utgå från hur många personer som behöver ett konto, antalet körningar och hur många stopp ni gör på en månad. Lägg till uppstart och support. Då kan ni jämföra både första årets kostnad och kostnaden när verksamheten växer.</p>

      <h2>Tre prisnivåer på marknaden</h2>
      <h3>Fast pris per företag</h3>
      <p>Med Aurora Transport betalar ni {SUBSCRIPTION_PRICE} Det blir {formatSek(12 * MONTHLY_FEE_SEK + SETUP_FEE_SEK)} för uppstart och tolv betalda månader och {formatSek(12 * MONTHLY_FEE_SEK)} för följande tolv månader vid oförändrat pris. Obegränsat antal förare ingår.</p>

      <h3>Pris per användare</h3>
      <p>Räkna separat på förare, trafikledare och administratörer. De kan behöva olika abonnemang. Se <Link to="/coredination-alternativ">räkneexempel för Coredination och Aurora Transport</Link> för en respektive fem användare.</p>

      <h3>Pris per stopp</h3>
      <p>En runda kan ha flera stopp. Räkna på både en lugn och en intensiv månad och kontrollera vilka volymer som påverkar support och införande. Se <Link to="/pindeliver-alternativ">prisvillkoren för pinDeliver</Link>.</p>

      <h2>Dolda kostnader att vara vaksam på</h2>
      <p>Be om skriftligt besked om vilka avgifter som ingår i offerten.</p>
      <ul>
        <li>Avgift per körorder eller per fordon</li>
        <li>Extra kostnad för mobilapp</li>
        <li>Obligatoriskt supportavtal</li>
        <li>Implementationskostnad (konsultarvode)</li>
        <li>Uppgraderingsavgifter</li>
      </ul>
      <p>Räkna alltid på total ägandekostnad (TCO) – inte bara månadspriset.</p>

      <h2>Vad ingår i ett bra TMS?</h2>
      <p>Oavsett pris bör ett modernt <Link to="/transportledningssystem">transportledningssystem</Link> erbjuda:</p>
      <ul>
        <li>Realtidsöversikt av körordrar och förare</li>
        <li>Mobilapp för förare (iOS och Android)</li>
        <li>Kommunikationsverktyg (chatt eller notiser)</li>
        <li>Rapporter och statistik</li>
        <li>Enkel onboarding utan konsulthjälp</li>
      </ul>

      <h2>Aurora Transport – prisvärt och transparent</h2>
      <p>Aurora Transport är byggt för att ge dig det du faktiskt behöver – utan att betala för det du aldrig använder. Fast pris, ingen bindningstid och onboarding du klarar själv.</p>

      <BlogCta text="Räkna på vad Aurora Transport kostar för ditt företag" to="/vad-kostar-transportledningssystem" />
    </BlogLayout>
  );
}
