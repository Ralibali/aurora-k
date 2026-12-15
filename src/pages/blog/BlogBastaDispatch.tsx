import { SUBSCRIPTION_PRICE } from '@/lib/transport-pricing';
import { blogPosts } from '@/lib/blog-data';
import { Link } from 'react-router-dom';
import { BlogLayout } from '@/components/BlogLayout';
import { BlogCta } from '@/components/BlogCta';

const post = blogPosts.find(item => item.slug === 'basta-dispatchsystemet-for-akeri-2026')!;

export default function BlogBastaDispatch() {
  return (
    <BlogLayout {...post}>
      <p>Välj en körning som planerades om under dagen. Låt föraren och trafikledaren prova hur ändringen syns i de system ni överväger. Följ sedan samma körning hela vägen till fakturaunderlaget.</p>

      <h2>Vad är ett dispatchsystem?</h2>
      <p>Ett dispatchsystem, ibland kallat <Link to="/transportledningssystem">transportledningssystem</Link> eller TMS (Transport Management System), är verktyget som samlar körningar och förare. Det hanterar körordrar, förartilldelning, realtidsövervakning och kommunikation mellan kontor och förare.</p>

      <h2>Vad ska du titta på när du väljer?</h2>
      <p>Innan du bestämmer dig bör du ställa dig tre frågor:</p>

      <p><strong>Hur stort är mitt företag?</strong> Stora speditörer behöver enterprise-system med EDI-integration. Mindre åkerier och bemanningsföretag behöver enkelhet och snabb onboarding – inte månader av implementation.</p>

      <p><strong>Hur tekniska är mina förare?</strong> Systemet måste fungera i praktiken, inte bara på pappret. En app som föraren förstår dag ett är värd mer än en plattform full av funktioner ingen använder.</p>

      <p><strong>Vad kostar det egentligen?</strong> Många system lockar med låg månadskostnad men tar betalt per körorder, per förare eller per modul. Räkna på hela året.</p>

      <h2>Aurora Transport – byggt för svenska åkerier</h2>
      <p>Aurora Transport är en molnbaserad dispatch- och bemanningsapp framtagen specifikt för svenska transportföretag och bemanningsbolag inom logistik.</p>

      <p>Med Aurora Transport kan du:</p>
      <ul>
        <li>Skapa och tilldela körordrar i realtid</li>
        <li>Se status och senast delade position när föraren delar sin plats</li>
        <li>Hantera bemanning och tillgänglighet</li>
        <li>Kommunicera direkt med förare via appen</li>
        <li>Komma åt allt från mobil, surfplatta eller dator</li>
      </ul>

      <p>Vid prenumeration betalar ni {SUBSCRIPTION_PRICE} Obegränsat antal förare ingår.</p>

      <h2>Frågor att jämföra inför ett byte</h2>
      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr><th>Arbetsmoment</th><th>Fråga till leverantören</th><th>Aurora Transport</th></tr>
          </thead>
          <tbody>
            <tr><td>Uppstart</td><td>Kan vi prova en körning före köp?</td><td>14 dagars provperiod utan betalkort</td></tr>
            <tr><td>Prissättning</td><td>Ändras priset när vi tar in en extra förare?</td><td>Fast månadspris per företag och en startavgift</td></tr>
            <tr><td>Förarapp</td><td>Behöver vi installera något?</td><td>Fungerar i mobilens webbläsare</td></tr>
            <tr><td>Support</td><td>Hur får vi hjälp?</td><td>På svenska via e-post på vardagar</td></tr>
          </tbody>
        </table>
      </div>
      <p>Se också vår <Link to="/coredination-alternativ">prisjämförelse med Coredination</Link> för exempel med en och fem användare.</p>

      <h2>Slutsats</h2>
      <p>Det bästa dispatchsystemet för åkeri 2026 är det som faktiskt används. Välj ett system som är enkelt att komma igång med, transparent i pris och anpassat till svenska förhållanden.</p>

      <BlogCta text="Testa Aurora Transport gratis i 14 dagar" to="/register" />
    </BlogLayout>
  );
}
