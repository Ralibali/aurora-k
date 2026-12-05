import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check, type LucideIcon } from 'lucide-react';
import { MarketingFooter, MarketingHeader } from '@/components/MarketingChrome';
import { BookingProductPreview, DispatchProductPreview, HomeProductPreview, RouteProductPreview } from '@/components/JuiceProductPreviews';
import { usePageMeta } from '@/lib/use-page-meta';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { useJsonLd } from '@/lib/use-json-ld';
import { MONTHLY_FEE_SEK, SETUP_FEE_SEK, formatSek } from '@/lib/transport-pricing';
import { TRIAL_DAYS } from '@/lib/trial';
import { priceGuide } from '@/content/buyer-comparisons';

export type AdsLandingContent = {
  title: string;
  description: string;
  path: string;
  breadcrumb: string;
  schemaDescription: string;
  eyebrow: string;
  headline: [string, string];
  lead: string;
  featuresTitle: string;
  features: { icon: LucideIcon; title: string; description: string }[];
  chapterTitle: string;
  chapterBody: string;
  detailPath: string;
  detailLabel: string;
  preview: 'booking' | 'dispatch' | 'route';
};

/** Campaign pages share the public product design and the actual signup/demo routes. */
export function AdsLanding({ content }: { content: AdsLandingContent }) {
  const canonical = `https://auroratransport.se${content.path}`;
  usePageMeta({ title: content.title, description: content.description, canonical, noindex: true });
  useBreadcrumbJsonLd(useMemo(() => [
    { name: 'Hem', url: 'https://auroratransport.se/' },
    { name: content.breadcrumb, url: canonical },
  ], [canonical, content.breadcrumb]));
  useJsonLd('campaign-application', useMemo(() => ({
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Aurora Transport',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    description: content.schemaDescription,
    offers: { '@id': 'https://auroratransport.se/#offer' },
  }), [content.schemaDescription]));

  return (
    <div className="marketing-page juice-landing campaign-page">
      <MarketingHeader />
      <main id="main-content">
        <section className="hero campaign-hero" aria-labelledby="campaign-title">
          <div className="juice-container hero-center">
            <p className="hero-eyebrow">{content.eyebrow}</p>
            <h1 className="hero-title" id="campaign-title"><span className="hero-line">{content.headline[0]}{' '}</span><span className="hero-line">{content.headline[1]}</span></h1>
            <p className="hero-sub">{content.lead}</p>
            <div className="campaign-actions">
              <Link to="/register" className="btn btn-blue">Prova gratis i {TRIAL_DAYS} dagar <ArrowUpRight size={16} aria-hidden="true" /></Link>
              <Link to="/boka-demo" className="btn btn-dark">Boka demo <ArrowUpRight size={16} aria-hidden="true" /></Link>
            </div>
            <p className="hero-trial-note">Inget betalkort under provperioden. Ingen bindningstid.</p>
            <HomeProductPreview />
          </div>
        </section>

        <section className="campaign-features" aria-labelledby="campaign-features-title">
          <div className="juice-container">
            <div className="campaign-section-heading"><p className="chapter-eyebrow">En sammanhängande arbetsdag</p><h2 className="section-heading" id="campaign-features-title">{content.featuresTitle}</h2></div>
            <div className="campaign-feature-grid">{content.features.map(feature => (
              <article key={feature.title}><feature.icon size={22} aria-hidden="true" /><h3>{feature.title}</h3><p>{feature.description}</p></article>
            ))}</div>
          </div>
        </section>

        <section className="chapters" aria-label="Se hur det fungerar">
          <div className="juice-container chapter">
            <div className="chapter-text"><p className="chapter-eyebrow">Kontoret och föraren</p><h2 className="chapter-heading">{content.chapterTitle}</h2><p className="chapter-body">{content.chapterBody}</p><div className="chapter-cta"><Link className="marketing-text-link" to={content.detailPath}>{content.detailLabel} <ArrowRight size={16} aria-hidden="true" /></Link></div></div>
            {content.preview === 'booking' ? <BookingProductPreview /> : content.preview === 'route' ? <RouteProductPreview /> : <DispatchProductPreview />}
          </div>
        </section>

        <section className="clients-section campaign-pricing" id="pris" aria-labelledby="campaign-price-title">
          <div className="juice-container">
            <p className="chapter-eyebrow">Tydligt från början</p><h2 className="section-heading" id="campaign-price-title">Ett pris. Hela verksamheten.</h2>
            <div className="home-pricing-plan">
              <div className="home-pricing-main"><p className="home-pricing-amount">{formatSek(MONTHLY_FEE_SEK)}<span>/mån</span></p><p>exkl. moms · obegränsat antal förare</p><div className="home-pricing-setup"><strong>{formatSek(SETUP_FEE_SEK)}</strong><span>i engångsavgift för setup och onboarding, exkl. moms.</span></div><Link to="/register" className="btn btn-blue">Prova gratis i {TRIAL_DAYS} dagar <ArrowUpRight size={16} aria-hidden="true" /></Link><p className="home-pricing-trial">Inget betalkort under provperioden. Ingen bindningstid.</p></div>
              <div className="home-pricing-included"><h3>Det här ingår</h3>{['Planering och körorder', 'Förarapp och tidrapportering', 'Fakturaunderlag och rapporter', 'Kundportal och bokningsförfrågningar', 'Support på svenska'].map(feature => <p key={feature}><Check size={17} aria-hidden="true" />{feature}</p>)}<Link to={priceGuide} className="marketing-text-link">Se hela priset och räkneexempel <ArrowRight size={15} aria-hidden="true" /></Link></div>
            </div>
          </div>
        </section>

        <section className="banner-section campaign-banner"><div className="juice-container"><div className="signup-banner"><div className="banner-glow" aria-hidden="true" /><h2 className="banner-title">Se hur det passar er arbetsdag.</h2><p className="banner-sub">Vi går igenom planering, förarapp och fakturaunderlag tillsammans. Du kan också skapa ett konto och börja prova själv.</p><div className="banner-actions"><Link to="/boka-demo" className="btn btn-dark">Boka demo</Link><Link to="/register" className="btn btn-white">Skapa konto <ArrowUpRight size={16} aria-hidden="true" /></Link></div></div></div></section>
      </main>
      <MarketingFooter />
    </div>
  );
}
