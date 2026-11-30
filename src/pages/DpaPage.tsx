import { Link } from 'react-router-dom';
import { LegalPageLayout } from '@/components/LegalPageLayout';
import { DPA_PATH, SUPPLIER, TERMS_PATH } from '@/lib/legal';

const subprocessors: [string, string, string][] = [
  ['Lovable Cloud med Supabase som underliggande plattform', 'Databas, inloggning, fillagring och serverfunktioner', 'Samtliga uppgifter i Tjänsten'],
  ['Resend, via Lovables e-postanslutning', 'E-post: notiser, uppdragsmejl och inkommande ordrar', 'E-postadresser, namn och meddelandets innehåll'],
  ['Google (Firebase Cloud Messaging) och Apple (Push Notification service)', 'Pushnotiser till förarappen', 'Enhetstoken och notisens innehåll'],
  ['Google (Maps Platform) och OpenStreetMap', 'Kartvisning och adressökning', 'Adresser, kartpositioner och användarens IP-adress'],
  ['Microsoft (Azure AI Document Intelligence)', 'Textigenkänning av uppladdade orderdokument, när funktionen används', 'Dokumentets innehåll'],
  ['Sentry (Functional Software), EU-lagring', 'Teknisk felrapportering efter användarens val', 'Tekniska felrapporter; kontakt- och formulärdata rensas bort'],
];

export default function DpaPage() {
  return (
    <LegalPageLayout
      title="Personuppgiftsbiträdesavtal"
      description="Personuppgiftsbiträdesavtal (PUB-avtal) för Aurora Transport enligt artikel 28 i dataskyddsförordningen, med underbiträden och säkerhetsåtgärder."
      path={DPA_PATH}
      updated="1 december 2026"
    >
      <h2>1. Parter och bakgrund</h2>
      <p>
        Detta personuppgiftsbiträdesavtal ingår i avtalet om Aurora Transport enligt <Link to={TERMS_PATH}>allmänna villkor</Link>. Kunden är personuppgiftsansvarig och{' '}
        {SUPPLIER.name}, org.nr {SUPPLIER.orgNumber}, är personuppgiftsbiträde för de personuppgifter som Kunden behandlar i Tjänsten.
        Begrepp har samma betydelse som i dataskyddsförordningen (EU) 2016/679.
      </p>

      <h2>2. Behandlingens art, ändamål och varaktighet</h2>
      <p>
        Biträdet behandlar personuppgifter endast för att tillhandahålla Tjänsten: planering och utförande av uppdrag, förarapp, tidrapportering, positionsdelning under pågående
        uppdrag, leveransbevis, avvikelser, fakturaunderlag och löneunderlag, rapporter, notiser och inkommande ordrar. Behandlingen pågår under avtalstiden och den
        raderingsperiod som anges i punkt 9.
      </p>

      <h2>3. Registrerade och personuppgifter</h2>
      <ul>
        <li><strong>Registrerade:</strong> Kundens anställda, förare och underleverantörer; Kundens kunder och deras kontaktpersoner; mottagare av leveranser; användare av kundportalen.</li>
        <li><strong>Personuppgifter:</strong> namn och kontaktuppgifter, användarkonton och roller, uppdrag och adresser, arbetstider och löneunderlag, frånvaro, positioner under pågående uppdrag och positionshistorik, foton, signaturer och namnförtydliganden, kommentarer och avvikelser, fordonskontroller, ordertexter och dokument samt enhetstoken för notiser.</li>
        <li>
          <strong>Känsliga uppgifter:</strong> uppgift om att en förare är sjuk kan vara en uppgift om hälsa. Tjänsten är inte avsedd för andra känsliga personuppgifter eller
          personnummer, och Kunden ska inte föra in sådana i fritextfält.
        </li>
      </ul>

      <h2>4. Kundens instruktioner</h2>
      <p>
        Biträdet behandlar personuppgifterna endast enligt Kundens dokumenterade instruktioner. Avtalet och Kundens inställningar och användning av Tjänstens funktioner utgör
        instruktionerna. Biträdet informerar Kunden om en instruktion enligt Biträdets bedömning strider mot dataskyddsregler. Kunden ansvarar för att det finns rättslig grund
        för behandlingen och för att de registrerade informeras, till exempel om positionsdelning.
      </p>

      <h2>5. Sekretess och säkerhet</h2>
      <p>
        Personer som behandlar personuppgifterna för Biträdets räkning omfattas av tystnadsplikt. Biträdet vidtar de tekniska och organisatoriska åtgärder som anges i bilaga 2
        för att skydda personuppgifterna, med hänsyn till behandlingens risker.
      </p>

      <h2>6. Underbiträden</h2>
      <p>
        Kunden ger Biträdet ett allmänt tillstånd att anlita de underbiträden som anges i bilaga 1. Biträdet meddelar Kunden minst 30 dagar innan ett nytt underbiträde anlitas
        eller ett befintligt byts ut. Kunden får invända av sakliga skäl och, om parterna inte kommer överens, säga upp avtalet innan ändringen genomförs. Biträdet ålägger
        underbiträden motsvarande skyldigheter som i detta avtal och ansvarar gentemot Kunden för deras behandling.
      </p>

      <h2>7. Överföring till tredje land</h2>
      <p>
        Personuppgifter får överföras till ett land utanför EU/EES endast om det finns en giltig grund enligt dataskyddsförordningen, till exempel ett beslut om adekvat skyddsnivå
        eller EU-kommissionens standardavtalsklausuler. Information om behandlingsplats och skyddsåtgärder för varje underbiträde lämnas på begäran.
      </p>

      <h2>8. Stöd till Kunden</h2>
      <ul>
        <li>Biträdet hjälper Kunden att besvara begäranden från registrerade, i första hand genom Tjänstens funktioner för att visa, rätta, exportera och radera uppgifter.</li>
        <li>Biträdet hjälper Kunden med säkerhet, konsekvensbedömningar och förhandssamråd i den mån det behövs, med hänsyn till behandlingens art och den information Biträdet har.</li>
        <li>
          Biträdet underrättar Kunden utan onödigt dröjsmål, och om möjligt inom 48 timmar efter att Biträdet fått kännedom om den, om en personuppgiftsincident som rör Kundens
          uppgifter. Underrättelsen innehåller den information som Kunden behöver för att uppfylla sina skyldigheter.
        </li>
        <li>
          Biträdet lämnar den information som behövs för att visa att skyldigheterna i detta avtal fullgörs. Granskning på plats sker efter överenskommelse, högst en gång per år,
          med minst 30 dagars varsel och på Kundens bekostnad.
        </li>
      </ul>

      <h2>9. När avtalet upphör</h2>
      <p>
        Kunden kan exportera uppgifter under avtalstiden. Biträdet raderar Kundens personuppgifter senast 90 dagar efter att avtalet har upphört, om inte Kunden dessförinnan
        begär att uppgifterna lämnas ut eller raderas tidigare, eller lag kräver att de sparas längre. Positionshistorik gallras även löpande efter den lagringstid Kunden har valt
        i Tjänsten (standard 90 dagar).
      </p>

      <h2>10. Ansvar och giltighet</h2>
      <p>
        Ansvar för skada till följd av behandlingen följer artikel 82 i dataskyddsförordningen och ansvarsbegränsningen i de allmänna villkoren, i den mån lagen tillåter.
        Avtalet gäller så länge Biträdet behandlar personuppgifter för Kundens räkning. Bestämmelserna om sekretess och radering gäller även därefter.
      </p>

      <h2>Bilaga 1. Underbiträden</h2>
      <div className="not-prose overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b"><th className="py-2 pr-3">Underbiträde</th><th className="py-2 pr-3">Tjänst</th><th className="py-2">Uppgifter</th></tr></thead>
          <tbody>
            {subprocessors.map(([name, service, data]) => (
              <tr key={name} className="border-b align-top"><td className="py-2 pr-3 font-medium">{name}</td><td className="py-2 pr-3">{service}</td><td className="py-2">{data}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm">
        Stripe hanterar Leverantörens egen fakturering av Kunden och är därför inte underbiträde för Kundens uppgifter. Integrationer som Kunden själv aktiverar, till exempel Fortnox,
        tar emot uppgifter på Kundens uppdrag och omfattas av Kundens avtal med den leverantören.
      </p>

      <h2>Bilaga 2. Säkerhetsåtgärder</h2>
      <ul>
        <li>All trafik mellan användare och Tjänsten krypteras med TLS.</li>
        <li>Kunders uppgifter hålls isär i databasen med radnivåbehörighet per företag, och åtkomst styrs per roll: administratör, förare och kundportal.</li>
        <li>Lösenord hanteras av inloggningstjänsten och lagras inte i klartext.</li>
        <li>Åtkomst till driftmiljön är begränsad till behörig personal hos Leverantören.</li>
        <li>Ändringar av uppdrag och hantering av avvikelser loggas med användare och tidpunkt.</li>
        <li>Positionshistorik gallras automatiskt efter den lagringstid Kunden har valt.</li>
        <li>Felrapporter rensas från kontaktuppgifter, formulärdata, cookies och URL-parametrar.</li>
      </ul>
    </LegalPageLayout>
  );
}
