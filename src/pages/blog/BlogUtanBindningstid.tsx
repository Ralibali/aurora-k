import { SUBSCRIPTION_PRICE } from '@/lib/transport-pricing';
import { blogPosts } from '@/lib/blog-data';
import { BlogLayout } from '@/components/BlogLayout';
import { BlogCta } from '@/components/BlogCta';

const post = blogPosts.find(item => item.slug === 'transportapp-utan-bindningstid')!;

export default function BlogUtanBindningstid() {
  return (
    <BlogLayout {...post}>
      <p>En månadsavgift säger inte hur länge ni måste betala. Fråga om både bindningstid och uppsägningstid och be leverantören visa när en uppsägning får effekt.</p>

      <h2>Varför bindningstider finns</h2>
      <p>Att flytta kundregister, anpassa ekonomisystem och utbilda förare tar tid. En leverantör kan fördela uppstartskostnaden över en avtalad period eller ta ut en startavgift. Be om en kalkyl som inkluderar båda delarna.</p>

      <h2>Vilken blir sista betalningen?</h2>
      <p>Anta att ni säger upp tjänsten mitt i en betalperiod. Kontrollera om abonnemanget slutar vid periodens slut, om en separat uppsägningstid gäller och om ni får tillbaka något av startavgiften.</p>

      <h2>Aurora Transport saknar bindningstid</h2>
      <p>Ni kan prova tjänsten i 14 dagar utan betalkort. Vid prenumeration betalar ni {SUBSCRIPTION_PRICE} Ni kan säga upp när som helst. Prenumerationen upphör vid betalperiodens slut. Påbörjad period och startavgift återbetalas inte.</p>

      <BlogCta text="Prova Aurora Transport i 14 dagar" to="/register" />
    </BlogLayout>
  );
}
