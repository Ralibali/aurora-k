import { SUBSCRIPTION_PRICE } from '@/lib/transport-pricing';

export const invoiceGuide = '/blogg/stam-av-transportunderlag-fore-fakturering';
export const priceGuide = '/vad-kostar-transportledningssystem';
export const buyerGuide = '/blogg/basta-transportledningssystemet-for-sma-akerier-2026';

export interface TransportSystem {
  name: string;
  price: string;
  audience: string;
  app: string;
  invoicing: string;
  invoicingGuide?: { href: string; label: string };
}

export const aurora: TransportSystem = {
  name: 'Aurora Transport',
  price: SUBSCRIPTION_PRICE,
  audience: 'Mindre åkerier och budfirmor som planerar egna körningar.',
  app: 'Körorder, start och stopp, förarkommentar och tidrapport.',
  invoicing: 'Granskning per uppdrag och CSV-export av fakturaunderlag. Fakturautkast i Fortnox kräver konfiguration. Kontrollera först att kopplingen är tillgänglig för ert företag.',
  invoicingGuide: { href: '/fortnox', label: 'Så fungerar kopplingen till Fortnox' },
};

export interface BuyerComparison extends TransportSystem {
  path: string;
  title: string;
  description: string;
  decision: string;
  checklist: string[];
  sources: { label: string; href: string }[];
}

export const comparisons: BuyerComparison[] = [
  {
    name: 'Alystra',
    path: '/alystra-alternativ',
    title: 'Alternativ till Alystra för små åkerier | Aurora Transport',
    description: 'Så planerar ni efter avvecklingen av Alystra. Stäm av order, historik och avräkningar med lastbilscentralen och jämför alternativ för egna körningar.',
    decision: 'Enligt Närkefrakt avvecklades Alystra den 30 juni 2026. Utgå från hur ni får order i dag. Om en lastbilscentral förmedlar körningarna behöver dess nya system kunna skicka uppdrag och ta emot era återrapporter. För ett åkeri som själv planerar och fakturerar sina körningar är Aurora ett alternativ.',
    price: 'Avvecklat enligt Närkefrakt. Jämför kostnaden för ert ersättningssystem.',
    audience: 'Har använts av lastbilscentraler och anslutna åkerier.',
    app: 'Förarflödet vid bytet bestäms av centralens efterföljande system.',
    invoicing: 'Stäm av utestående uppdrag och avräkningar med centralen.',
    checklist: [
      'Be centralen bekräfta hur order och återrapportering ska fungera efter bytet.',
      'Säkra läsbar historik med kundreferenser, öppna avräkningar och bilagor innan åtkomsten upphör.',
      'Följ en egen körning från tilldelning till avräkning eller fakturaunderlag i den nya lösningen.',
    ],
    sources: [
      { label: 'Närkefrakt om systembytet', href: 'https://www.narkefrakt.se/aktuellt/systembyte-hos-narkefrakt' },
    ],
  },
  {
    name: 'Hogia Transport',
    path: '/hogia-transport-alternativ',
    title: 'Hogia Transport eller Aurora Transport för ert åkeri?',
    description: 'Jämför Hogia Moveit och Aurora Transport på chaufförsapp, fakturaunderlag, pris och införande. Se vad som passar entreprenad respektive mindre åkerier.',
    decision: 'Hogia har flera transportprodukter. Här jämför vi Moveit, som passar när en entreprenör beställer arbete och behöver digitala följesedlar. Ta med en beställning från er största kund till en visning. Har ni egna körorder och vill samla chaufförernas tider och fakturaunderlag till ett fast månadspris, prova samma uppdrag i Aurora.',
    price: 'Hogia anger från 325 kr/mån för Moveit och lämnar offert per nivå. Bas omfattar upp till en kontorsanvändare och tio chaufförer.',
    audience: 'Transportörer och entreprenörer med arbetsorder och följesedlar.',
    app: 'Moveits chaufförsapp och digital följesedel ingår i alla tre nivåer.',
    invoicing: 'Fakturaunderlag och prislistor i samtliga Moveit-nivåer.',
    checklist: [
      'Skriv ned vilken Hogia-produkt och vilka integrationer ni använder i dag.',
      'Ta fram en arbetsorder med följesedel, projektkod och kundens fakturareferens.',
      'Jämför rader och belopp i ekonomisystemet innan ni flyttar fler kunder.',
    ],
    sources: [{ label: 'Hogia om Moveit och abonnemangen', href: 'https://www.hogia.se/produkter/hogia-moveit' }],
  },
  {
    name: 'pinDeliver',
    path: '/pindeliver-alternativ',
    title: 'pinDeliver eller Aurora Transport för ert åkeri?',
    description: 'Välj mellan ruttplanering per stopp och uppföljning per uppdrag. Jämför chaufförsapp, pris och fakturaunderlag för era egna körningar.',
    decision: 'pinDeliver passar när många mottagare på samma tur behöver leveransbesked och ni vill optimera stoppordningen. Aurora passar när ni räknar tid och intäkt per kunduppdrag och vill att alla förare ska ingå i månadspriset. Jämför en verklig veckas antal stopp med antalet uppdrag och kontrollera vilka tillägg ni behöver.',
    price: '5 kr per stopp före volymrabatt. Telefon- och e-postsupport kostar 2 000 kr/mån under 500 stopp/mån och ingår över 500. Självstart finns. Införandestöd Light kostar 40 000 kr under 100 stopp/dag och ingår från 100 stopp/dag.',
    audience: 'Distribution med många stopp, tidsfönster och mottagaravisering.',
    app: 'Digital körlista, skanning, foto och signatur i chaufförsappen.',
    invoicing: 'Order- och statusdata till affärssystem via integration. Bekräfta fakturaflödet i offerten.',
    checklist: [
      'Räkna stopp per dag och månad. Vid exakt 500 stopp per månad, be pinDeliver bekräfta supportpriset. Kontrollera även införande och integrationer.',
      'Testa en runda med tidsfönster och flera mottagare. Kontrollera vad mottagaren ser.',
      'Följ leveransbevis och debitering vidare till ekonomisystemet för samma runda.',
    ],
    sources: [{ label: 'pinDeliver om priser och villkor', href: 'https://pindeliver.com/pris/' }],
  },
];
