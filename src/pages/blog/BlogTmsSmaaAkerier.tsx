import { SUBSCRIPTION_PRICE } from '@/lib/transport-pricing';
import { blogPosts } from '@/lib/blog-data';
import { BlogLayout } from '@/components/BlogLayout';
import { BlogCta } from '@/components/BlogCta';

const post = blogPosts.find(item => item.slug === 'transportledningssystem-for-sma-akerier')!;

export default function BlogTmsSmaaAkerier() {
  return (
    <BlogLayout {...post}>
      <p>På ett litet åkeri kan samma person planera rutten, svara på kundfrågor och förbereda faktureringen. Prova vad som händer när kunden ändrar lossningstiden och föraren behöver få besked om ändringen.</p>
      <p>Jämför hur lätt det är att hitta ett uppdrag, vem som får uppdateringar och vilka uppgifter som följer med till fakturaunderlaget.</p>

      <h2>Vad behöver ett litet åkeri egentligen?</h2>
      <p>Börja med det som måste fungera under ett arbetspass.</p>
      <ul>
        <li>En enkel vy över alla aktiva körordrar</li>
        <li>Snabb förartilldelning, helst med ett klick</li>
        <li>En app som föraren kan installera på sin egen telefon</li>
        <li>Tydlig historik och rapportering för fakturering</li>
        <li>Pris som inte äter upp din marginal</li>
      </ul>

      <h2>Undvik vanliga misstag</h2>
      <p><strong>Misstag 1: Välja system baserat på funktionslista.</strong> Fler funktioner är inte bättre. Varje onödig funktion är en knapp din personal måste lära sig – och en anledning att inte logga in.</p>
      <p><strong>Misstag 2: Ignorera mobilupplevelsen.</strong> Dina förare arbetar i bilen, inte vid ett skrivbord. Om appen är klumpig slutar de använda den.</p>
      <p><strong>Misstag 3: Jämföra enbart månadspriset.</strong> Ta även med startavgiften, extraförare under högsäsong och eventuella licenser för kontoret.</p>

      <h2>Vad ingår när ni lägger till fler förare?</h2>
      <p>Vid prenumeration på Aurora Transport betalar ni {SUBSCRIPTION_PRICE} Månadspriset är detsamma när ni lägger till fler förare. Under provperioden kan ni bjuda in en förare och prova hela körningen innan ni bestämmer er.</p>

      <BlogCta text="Kom igång med Aurora Transport idag" to="/register" />
    </BlogLayout>
  );
}
