import editorialArticles from '../content/editorial/articles.json';

export interface BlogPost {
  slug: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  publishDate: string;
  modifiedDate?: string;
  readTime: string;
  excerpt: string;
  tags: string[];
}

export const blogPosts: BlogPost[] = [
  ...editorialArticles,
  {
    slug: 'basta-transportledningssystemet-for-sma-akerier-2026',
    title: 'Bästa transportledningssystemet för små åkerier 2026',
    seoTitle: 'Bästa transportledningssystemet för små åkerier? Jämför fyra',
    metaDescription: 'Jämför Aurora Transport, Alystra, Hogia Moveit och pinDeliver. Se pris, målgrupp, chaufförsapp och fakturering och prova en egen körning före köp.',
    publishDate: '2026-07-03',
    modifiedDate: '2026-12-15',
    readTime: '6 min',
    excerpt: 'Fyra system jämförda på pris, chaufförsapp och fakturaunderlag. Så testar ni valet med en av era egna körningar.',
    tags: ['transportledningssystem', 'små åkerier', 'jämförelse'],
  },
  {
    slug: 'basta-dispatchsystemet-for-akeri-2026',
    title: 'Bästa dispatchsystemet för åkeri 2026 – så väljer du rätt',
    seoTitle: 'Bästa dispatchsystemet för åkeri 2026 – Jämförelse & Guide',
    metaDescription: 'Letar du efter det bästa dispatchsystemet för ditt åkeri 2026? Vi jämför funktioner, pris och användarvänlighet – och vad Aurora Transport erbjuder.',
    publishDate: '2026-04-01',
    modifiedDate: '2026-12-15',
    readTime: '5 min',
    excerpt: 'Vilka frågor bör ni ställa om körorder, pris, mobilstöd och uppstart? Prova med en förare och en egen körning.',
    tags: ['dispatchsystem', 'åkeri', 'jämförelse'],
  },
  {
    slug: 'hur-digitaliserar-man-sin-budtjanst',
    title: 'Hur digitaliserar man sin budtjänst? En praktisk guide',
    seoTitle: 'Hur digitaliserar man sin budtjänst? Steg-för-steg guide 2026',
    metaDescription: 'Kör du fortfarande budtjänst med papper, telefon och Excel? Lär dig hur du digitaliserar din budtjänst steg för steg – och börja spara tid redan i veckan.',
    publishDate: '2026-03-28',
    readTime: '5 min',
    excerpt: 'Många budföretag startar med telefon och Excel. Vi visar hur du digitaliserar steg för steg.',
    tags: ['budtjänst', 'digitalisering'],
  },
  {
    slug: 'vad-kostar-ett-transportledningssystem',
    title: 'Vad kostar ett transportledningssystem 2026?',
    seoTitle: 'Vad kostar ett transportledningssystem? Priser & jämförelse 2026',
    metaDescription: 'Vad kostar ett TMS egentligen? Vi reder ut prissättningen för transportledningssystem – från enterprise-lösningar till prisvärda alternativ för små åkerier.',
    publishDate: '2026-03-24',
    modifiedDate: '2026-12-15',
    readTime: '5 min',
    excerpt: 'Räkna på abonnemang, uppstart och antal användare när ni jämför system för åkeriet.',
    tags: ['TMS', 'pris', 'transportledningssystem'],
  },
  {
    slug: 'transportledningssystem-for-sma-akerier',
    title: 'Transportledningssystem för små åkerier – vad passar dig?',
    seoTitle: 'Transportledningssystem för små åkerier – vad passar dig?',
    metaDescription: 'Är du ett litet åkeri på 1–20 fordon? Här är vad du ska tänka på när du väljer ett transportledningssystem – och vilka system som faktiskt passar din storlek.',
    publishDate: '2026-03-20',
    modifiedDate: '2026-12-15',
    readTime: '4 min',
    excerpt: 'Jämför körorder, förarapp och totalkostnad för det lilla åkeriet.',
    tags: ['åkeri', 'småföretag', 'TMS'],
  },
  {
    slug: 'dispatch-app-forare-transport',
    title: 'Dispatch-app för förare – vad ska man kräva 2026?',
    seoTitle: 'Dispatch-app för förare – vad ska man kräva 2026?',
    metaDescription: 'Vad skiljer en bra dispatch-app från en dålig? Vi listar de viktigaste funktionerna din förare behöver – och hur du undviker en app ingen vill använda.',
    publishDate: '2026-03-16',
    readTime: '4 min',
    excerpt: 'En dispatch-app är bara värdefull om den faktiskt används. Vi listar vad föraren verkligen behöver.',
    tags: ['dispatch-app', 'förare', 'mobilapp'],
  },
  {
    slug: 'bemanningsbolag-transport-system',
    title: 'System för bemanningsbolag inom transport – vad behöver du egentligen?',
    seoTitle: 'System för bemanningsbolag inom transport – guide 2026',
    metaDescription: 'Driver du ett bemanningsbolag inom transport? Här är vad du behöver i ett system för att hantera förare, uppdrag och kundkommunikation effektivt.',
    publishDate: '2026-03-12',
    readTime: '5 min',
    excerpt: 'Bemanningsbolag inom transport har unika utmaningar. Vi visar vilket system som löser dem.',
    tags: ['bemanningsbolag', 'transport', 'system'],
  },
  {
    slug: 'skillnad-tms-dispatch-system',
    title: 'TMS vs dispatchsystem – vad är skillnaden?',
    seoTitle: 'TMS vs Dispatchsystem – vad är skillnaden och vad behöver du?',
    metaDescription: 'TMS, dispatchsystem, transportledningssystem – vad är skillnaden egentligen? Vi reder ut begreppen och hjälper dig välja rätt typ av system.',
    publishDate: '2026-03-08',
    readTime: '4 min',
    excerpt: 'TMS, dispatchsystem, FMS – vi reder ut begreppen och hjälper dig välja rätt.',
    tags: ['TMS', 'dispatchsystem', 'jämförelse'],
  },
  {
    slug: 'transportapp-utan-bindningstid',
    title: 'Transportapp utan bindningstid – finns det?',
    seoTitle: 'Transportapp utan bindningstid – finns det? (2026)',
    metaDescription: 'Trött på långa kontrakt och bindningstider för din transportapp? Vi visar vilka alternativ som finns – och varför flexibilitet bör vara ett krav, inte en lyx.',
    publishDate: '2026-03-04',
    modifiedDate: '2026-12-15',
    readTime: '4 min',
    excerpt: 'Så jämför ni bindningstid, uppsägningstid och startavgifter innan ni väljer en transportapp.',
    tags: ['bindningstid', 'SaaS', 'transport'],
  },
  {
    slug: 'digitalt-korordrersystem-fordelar',
    title: 'Fördelar med digitalt körordersystem – vad vinner du egentligen?',
    seoTitle: 'Fördelar med digitalt körordersystem – spara tid & pengar',
    metaDescription: 'Vad vinner du egentligen på att gå från papper och Excel till ett digitalt körordersystem? Vi listar de konkreta fördelarna – och vad det faktiskt kostar att vänta.',
    publishDate: '2026-02-28',
    readTime: '4 min',
    excerpt: 'Vad kostar det att INTE digitalisera? Vi räknar på det – och visar konkreta fördelar.',
    tags: ['körordersystem', 'digitalisering'],
  },
  {
    slug: 'byta-dispatchsystem-guide',
    title: 'Byta dispatchsystem? Så gör du utan att tappa fart',
    seoTitle: 'Byta dispatchsystem? Så gör du utan att tappa fart i verksamheten',
    metaDescription: 'Att byta dispatchsystem mitt i löpande drift verkar riskabelt – men det behöver det inte. Här är en guide för smidig migrering utan stopp i flödet.',
    publishDate: '2026-02-24',
    readTime: '4 min',
    excerpt: 'Byta system mitt i drift låter riskabelt. Vi visar hur du gör det smidigt i 5 steg.',
    tags: ['byte', 'dispatchsystem', 'migration'],
  },
];
