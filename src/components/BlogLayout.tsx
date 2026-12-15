import { GuideScreenshot } from '@/components/ProductScreenshot';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';
import { blogPosts } from '@/lib/blog-data';
import { useMemo, ReactNode } from 'react';
import { usePageMeta } from '@/lib/use-page-meta';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { useJsonLd } from '@/lib/use-json-ld';

interface BlogLayoutProps {
  slug: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  publishDate: string;
  modifiedDate?: string;
  readTime: string;
  children: ReactNode;
}

export function BlogLayout({ slug, title, seoTitle, metaDescription, publishDate, modifiedDate, readTime, children }: BlogLayoutProps) {
  const canonical = `https://auroratransport.se/blogg/${slug}`;

  usePageMeta({
    title: seoTitle,
    description: metaDescription,
    canonical,
    ogImage: 'https://auroratransport.se/og-image.png',
    ogType: 'article',
  });

  useBreadcrumbJsonLd(useMemo(() => [
    { name: 'Hem', url: 'https://auroratransport.se/' },
    { name: 'Blogg', url: 'https://auroratransport.se/blogg' },
    { name: title, url: canonical },
  ], [title, canonical]));

  useJsonLd(`blogposting-${slug}`, {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    name: title,
    description: metaDescription,
    datePublished: publishDate,
    dateModified: modifiedDate ?? publishDate,
    inLanguage: 'sv-SE',
    author: {
      '@type': 'Organization',
      name: 'Aurora Transport',
      url: 'https://auroratransport.se/',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Aurora Media AB',
      logo: {
        '@type': 'ImageObject',
        url: 'https://auroratransport.se/icon-512x512.png',
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonical,
    },
  });

  const currentPost = blogPosts.find(post => post.slug === slug);
  const relatedPosts = blogPosts
    .filter(post => post.slug !== slug)
    .map(post => ({ post, score: post.tags.filter(tag => currentPost?.tags.includes(tag)).length }))
    .sort((a, b) => b.score - a.score || b.post.publishDate.localeCompare(a.post.publishDate))
    .slice(0, 3).map(item => item.post);
  const displayDate = new Date(`${modifiedDate ?? publishDate}T12:00:00`).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="marketing-page">
      <MarketingHeader />
      <main id="main-content" className="journal-article-main">
        <div className="journal-article-heading">
          <Link to="/blogg" className="journal-back"><ArrowLeft size={16} aria-hidden="true" /> Alla guider</Link>
          <div className="journal-article-meta"><span>{modifiedDate ? 'Uppdaterad ' : ''}<time dateTime={modifiedDate ?? publishDate}>{displayDate}</time></span><span>{readTime} läsning</span></div>
          <h1>{title}</h1>
        </div>
        <article className="journal-prose prose prose-lg max-w-none [overflow-wrap:anywhere]">
          {children}
        </article>
        <GuideScreenshot slug={slug} />
        {relatedPosts.length > 0 && <aside className="journal-related">
          <h2>Läs vidare</h2>
          <div>{relatedPosts.map(post => <Link key={post.slug} to={`/blogg/${post.slug}`}><span>{post.title}</span><ArrowUpRight size={20} aria-hidden="true" /></Link>)}</div>
        </aside>}
      </main>
      <MarketingFooter />
    </div>
  );
}
