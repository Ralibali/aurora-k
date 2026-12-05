import { Link } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { usePageMeta } from '@/lib/use-page-meta';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { blogPosts, type BlogPost } from '@/lib/blog-data';
import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';

const topics = [
  { id: 'all', label: 'Alla guider', matches: () => true },
  { id: 'planning', label: 'Planering', matches: (post: BlogPost) => /planer|körorder|bokning|uppdrag|stopp|leverans/i.test(post.title + ' ' + post.tags.join(' ')) },
  { id: 'drivers', label: 'Förare & tid', matches: (post: BlogPost) => /förare|chaufför|tidrapport|arbetstid|väntetid|pass|bemanning/i.test(post.title + ' ' + post.tags.join(' ')) },
  { id: 'finance', label: 'Ekonomi', matches: (post: BlogPost) => /faktura|pris|kost|underlag|ekonomi/i.test(post.title + ' ' + post.tags.join(' ')) },
  { id: 'systems', label: 'Välja system', matches: (post: BlogPost) => /system|jämför|digitaliser|bindningstid|byta/i.test(post.title + ' ' + post.tags.join(' ')) },
];

const formatDate = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' });

export default function BlogIndex() {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('all');
  usePageMeta({
    title: 'Blogg – Aurora Transport | Guider för transportföretag',
    description: 'Läs guider, jämförelser och tips om dispatchsystem, transportledning och digitalisering av budtjänst. Skrivet för svenska transportföretag.',
    canonical: 'https://auroratransport.se/blogg',
    ogImage: 'https://auroratransport.se/og-image.png',
  });
  useBreadcrumbJsonLd(useMemo(() => [
    { name: 'Hem', url: 'https://auroratransport.se/' },
    { name: 'Blogg', url: 'https://auroratransport.se/blogg' },
  ], []));

  const filteredPosts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('sv-SE');
    const selectedTopic = topics.find(item => item.id === topic) ?? topics[0];
    return [...blogPosts]
      .sort((a, b) => b.publishDate.localeCompare(a.publishDate))
      .filter(post => selectedTopic.matches(post) && (!normalizedQuery || `${post.title} ${post.excerpt} ${post.tags.join(' ')}`.toLocaleLowerCase('sv-SE').includes(normalizedQuery)));
  }, [query, topic]);

  return (
    <div className="marketing-page">
      <MarketingHeader />
      <main id="main-content" className="marketing-container journal-main">
        <header className="journal-heading">
          <p className="marketing-eyebrow">Kunskapsbanken</p>
          <h1>En enklare vardag<br /><span>börjar med rätt kunskap.</span></h1>
          <p>Guider, jämförelser och konkreta råd för dig som driver ett transportföretag.</p>
        </header>

        <div className="journal-controls">
          <div className="journal-search">
            <Search size={19} aria-hidden="true" />
            <label htmlFor="guide-search" className="sr-only">Sök bland guider</label>
            <input id="guide-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Vad vill du läsa om?" autoComplete="off" />
            {query && <button type="button" onClick={() => setQuery('')} aria-label="Rensa sökningen"><X size={18} aria-hidden="true" /></button>}
          </div>
          <div className="journal-topics" role="group" aria-label="Filtrera guider efter ämne">
            {topics.map(item => <button key={item.id} type="button" aria-pressed={topic === item.id} onClick={() => setTopic(item.id)}>{item.label}</button>)}
          </div>
        </div>

        <p className="journal-result-count" role="status" aria-live="polite">{filteredPosts.length} {filteredPosts.length === 1 ? 'guide' : 'guider'}{query.trim() ? ` för ”${query.trim()}”` : ''}</p>
        <div className="journal-grid">
          {filteredPosts.map((post, index) => (
            <article key={post.slug} className={`journal-card ${index === 0 && !query && topic === 'all' ? 'journal-card-featured' : ''}`}>
              <Link to={`/blogg/${post.slug}`}>
                <div className="journal-card-top"><span>{post.tags[0]}</span><ArrowUpRight size={22} aria-hidden="true" /></div>
                <h2>{post.title}</h2>
                <p>{post.excerpt}</p>
                <div className="journal-card-meta"><time dateTime={post.modifiedDate ?? post.publishDate}>{post.modifiedDate ? 'Uppdaterad ' : ''}{formatDate(post.modifiedDate ?? post.publishDate)}</time><span>{post.readTime} läsning</span></div>
              </Link>
            </article>
          ))}
        </div>
        {filteredPosts.length === 0 && <div className="journal-empty"><h2>Ingen guide matchar just nu.</h2><p>Prova ett annat sökord eller visa alla ämnen.</p><button className="marketing-button marketing-button-outline" onClick={() => { setQuery(''); setTopic('all'); }}>Visa alla guider</button></div>}

        <aside className="journal-cta"><div><p className="marketing-eyebrow">Från läsning till arbetsdag</p><h2>Se hur det fungerar för ert åkeri.</h2><p>Vi går igenom planering, förarapp och fakturaunderlag tillsammans.</p></div><Link to="/boka-demo" className="marketing-button">Boka en demo <ArrowUpRight size={18} aria-hidden="true" /></Link></aside>
      </main>
      <MarketingFooter />
    </div>
  );
}
