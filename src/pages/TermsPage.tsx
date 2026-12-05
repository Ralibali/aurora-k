import { Link } from 'react-router-dom';
import { LegalPageLayout } from '@/components/LegalPageLayout';
import { DPA_PATH, SUPPLIER, TERMS_PATH } from '@/lib/legal';
import { formatSek, MONTHLY_FEE_SEK, SETUP_FEE_SEK } from '@/lib/transport-pricing';

export default function TermsPage() {
  return (
    <LegalPageLayout
      title="Allmänna villkor"
      description="Allmänna villkor för Aurora Transport: provperiod, pris, betalning, uppsägning, ansvar och personuppgifter."
      path={TERMS_PATH}
      updated="1 december 2026"
    >
      <h2>1. Parter och tillämpning</h2>
      <p>
        Dessa villkor gäller när ett företag (”Kunden”) använder Aurora Transport (”Tjänsten”), som tillhandahålls av {SUPPLIER.name}, org.nr {SUPPLIER.orgNumber} (”Leverantören”).
        Avtalet ingås när Kunden registrerar ett konto och godkänner villkoren. Den som registrerar kontot intygar att hen har rätt att företräda Kunden.
        Tjänsten riktar sig till företag och andra näringsidkare.
      </p>
      <p>Avtalet består av dessa villkor och <Link to={DPA_PATH}>personuppgiftsbiträdesavtalet</Link>. Vid motstridighet i frågor om personuppgifter gäller personuppgiftsbiträdesavtalet.</p>

      <h2>2. Tjänsten</h2>
      <p>
        Tjänsten är ett webbaserat transportledningssystem med förarapp för bland annat uppdragsplanering, tidrapportering, leveransbevis, fakturaunderlag och rapporter.
        Leverantören utvecklar Tjänsten löpande och får ändra funktioner, så länge Tjänstens huvudsakliga innehåll inte försämras väsentligt.
        Integrationer som Kunden själv aktiverar, till exempel Fortnox eller telematik, omfattas också av den andra leverantörens villkor.
      </p>

      <h2>3. Provperiod</h2>
      <p>
        Nya kunder får en kostnadsfri provperiod på 14 dagar med full tillgång. Inget betalkort krävs. Startar Kunden ingen prenumeration låses kontot när provperioden slutar.
        Uppgifterna finns då kvar enligt punkt 11, och kontot öppnas igen när prenumerationen startas.
      </p>

      <h2>4. Pris och betalning</h2>
      <ul>
        <li>Månadsavgift: {formatSek(MONTHLY_FEE_SEK)} exkl. moms per företag, med obegränsat antal förare.</li>
        <li>Uppstart: {formatSek(SETUP_FEE_SEK)} exkl. moms, en gång, för konfiguration och genomgång.</li>
        <li>Moms tillkommer enligt lag.</li>
      </ul>
      <p>
        Avgifterna betalas i förskott för en månad i taget med kort via Leverantörens betalleverantör Stripe. Kvitto och faktura skickas digitalt.
        Betalas inte avgiften får Leverantören begränsa åtkomsten till Tjänsten tills betalning har skett.
        Prisändringar meddelas minst 30 dagar innan de börjar gälla. Kunden får säga upp prenumerationen innan ändringen träder i kraft.
      </p>

      <h2>5. Avtalstid och uppsägning</h2>
      <p>
        Det finns ingen bindningstid. Prenumerationen löper en månad i taget och kan sägas upp när som helst, i betalningsportalen under inställningarna i Tjänsten eller via e-post till{' '}
        <a href={`mailto:${SUPPLIER.email}`}>{SUPPLIER.email}</a>. Uppsägningen gäller från slutet av den betalperiod som pågår. Påbörjad period och uppstartsavgift återbetalas inte.
      </p>
      <p>
        Leverantören får säga upp avtalet med 30 dagars varsel. Leverantören får säga upp avtalet med omedelbar verkan om Kunden väsentligt bryter mot avtalet
        och inte rättar till det inom 10 dagar efter påpekande, eller om Kunden går i konkurs eller på annat sätt kan antas vara på obestånd.
      </p>

      <h2>6. Kundens ansvar</h2>
      <ul>
        <li>Kunden ansvarar för de uppgifter Kunden och dess användare för in, för användarkonton och behörigheter och för att användarna följer dessa villkor.</li>
        <li>Kunden ansvarar för att ha rättslig grund för de personuppgifter som behandlas i Tjänsten, till exempel förares positioner, tidrapporter och frånvaro, och för att informera förare och andra berörda.</li>
        <li>
          Kunden ansvarar för att kontrollera underlag från Tjänsten, till exempel fakturaunderlag, tider och ruttförslag, innan de används.
          Tjänsten ersätter inte lagstadgade dokument, system eller kontroller, såsom färdskrivare, ADR-handlingar eller bokföring.
        </li>
        <li>Tjänsten får inte användas i strid med lag eller för att störa, belasta onormalt eller kringgå Tjänstens säkerhet.</li>
      </ul>

      <h2>7. Personuppgifter</h2>
      <p>
        För personuppgifter som Kunden behandlar i Tjänsten är Kunden personuppgiftsansvarig och Leverantören personuppgiftsbiträde enligt{' '}
        <Link to={DPA_PATH}>personuppgiftsbiträdesavtalet</Link>. För Kundens kontaktuppgifter och fakturering är Leverantören personuppgiftsansvarig enligt{' '}
        <Link to="/privacy">integritetspolicyn</Link>.
      </p>

      <h2>8. Drift och support</h2>
      <p>
        Leverantören strävar efter hög tillgänglighet men garanterar inte att Tjänsten alltid fungerar utan avbrott eller fel. Planerat underhåll görs i första hand utanför kontorstid.
        Support ges på svenska via <a href={`mailto:${SUPPLIER.email}`}>{SUPPLIER.email}</a> på vardagar, normalt med svar inom en arbetsdag.
      </p>

      <h2>9. Rättigheter</h2>
      <p>
        Leverantören äger alla immateriella rättigheter till Tjänsten. Kunden får under avtalstiden en icke-exklusiv rätt att använda Tjänsten i sin verksamhet.
        Kunden äger de uppgifter Kunden för in. Leverantören får använda anonymiserad och sammanställd statistik om hur Tjänsten används för att utveckla Tjänsten.
      </p>

      <h2>10. Ansvarsbegränsning</h2>
      <p>
        Leverantören ansvarar inte för indirekta skador eller följdskador, till exempel utebliven vinst, förlorade intäkter, förlorade uppgifter eller krav från tredje man,
        utom vid uppsåt eller grov vårdslöshet. Leverantörens sammanlagda ansvar enligt avtalet är begränsat till de avgifter Kunden har betalat för Tjänsten under de
        tolv månader som föregick den händelse som orsakade skadan. Krav ska framställas skriftligen inom tre månader från det att Kunden upptäckte, eller borde ha upptäckt, grunden för kravet.
      </p>

      <h2>11. Uppgifter när avtalet upphör</h2>
      <p>
        Kunden kan exportera uppgifter med Tjänstens exportfunktioner eller begära en export via e-post. Uppgifterna raderas senast 90 dagar efter att avtalet har upphört
        eller en provperiod har avslutats utan prenumeration, om inte Kunden dessförinnan begär tidigare radering eller lag kräver att uppgifter sparas längre. Under den tiden kan kontot öppnas igen.
      </p>

      <h2>12. Force majeure</h2>
      <p>
        Ingen part ansvarar för förseningar eller fel som beror på omständigheter utanför partens kontroll, till exempel avbrott hos el-, tele- eller molnleverantörer,
        myndighetsbeslut, krig, naturkatastrof, strejk eller omfattande cyberangrepp.
      </p>

      <h2>13. Ändringar av villkoren</h2>
      <p>
        Leverantören får ändra villkoren. Ändringar som är till nackdel för Kunden meddelas via e-post eller i Tjänsten minst 30 dagar innan de börjar gälla.
        Godtar Kunden inte ändringen får Kunden säga upp avtalet innan ändringen träder i kraft.
      </p>

      <h2>14. Överlåtelse</h2>
      <p>Kunden får inte överlåta avtalet utan Leverantörens skriftliga samtycke. Leverantören får överlåta avtalet till ett bolag som tar över Tjänsten.</p>

      <h2>15. Tillämplig lag och tvister</h2>
      <p>Svensk lag gäller för avtalet. Tvister avgörs av allmän domstol med Linköpings tingsrätt som första instans.</p>
    </LegalPageLayout>
  );
}
