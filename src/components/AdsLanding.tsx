import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Check, type LucideIcon } from 'lucide-react';
import { MarketingFooter, MarketingHeader } from '@/components/MarketingChrome';
import { BookingProductPreview, DispatchProductPreview, HomeProductPreview, RouteProductPreview } from '@/components/ProductPreviews';
import { usePageMeta } from '@/lib/use-page-meta';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { MONTHLY_FEE_SEK, SETUP_FEE_SEK, formatSek } from '@/lib/transport-pricing';
import { TRIAL_DAYS } from '@/lib/trial';
import { priceGuide } from '@/content/buyer-comparisons';

export type AdsLandingContent = {
  title: string;
  description: string;
  path: string;
  breadcrumb: string;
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

  return (
    <div className="marketing-page">
      <MarketingHeader />
      <main id="main-content">
        <section className="hero" aria-labelledby="campaign-title">
          <div className="marketing-container">
            <div className="hero-top">
              <div>
                <p className="hero-topic">{content.eyebrow}</p>
                <h1 className="hero-title" id="campaign-title"><span>{content.headline[0]}{' '}</span><span>{content.headline[1]}</span></h1>
              </div>
              <div className="hero-start">
                <p className="hero-sub">{content.lead}</p>
                <div className="hero-actions">
                  <Link to="/register" className="marketing-button">Prova gratis i {TRIAL_DAYS} dagar</Link>
                  <Link to="/boka-demo" className="marketing-button marketing-button-outline">Boka demo</Link>
                </div>
                <p className="hero-note">Inget betalkort under provperioden. Ingen bindningstid.</p>
              </div>
            </div>
            <HomeProductPreview />
          </div>
        </section>

        <section className="section" aria-labelledby="campaign-features-title">
          <div className="marketing-container">
            <div className="section-head"><h2 id="campaign-features-title">{content.featuresTitle}</h2></div>
            <div className="feature-grid">{content.features.map(feature => (
              <article key={feature.title}><feature.icon size={24} aria-hidden="true" /><h3>{feature.title}</h3><p>{feature.description}</p></article>
            ))}</div>
          </div>
        </section>

        <section className="marketing-container chapters" aria-label="Se hur det fungerar">
          <div className="chapter">
            <div className="chapter-text"><h2>{content.chapterTitle}</h2><p>{content.chapterBody}</p><div className="chapter-links"><Link className="marketing-text-link" to={content.detailPath}>{content.detailLabel}</Link></div></div>
            {content.preview === 'booking' ? <BookingProductPreview /> : content.preview === 'route' ? <RouteProductPreview /> : <DispatchProductPreview />}
          </div>
        </section>

        <section className="section" id="pris" aria-labelledby="campaign-price-title">
          <div className="marketing-container">
            <div className="section-head"><h2 id="campaign-price-title">Ett pris. Hela verksamheten.</h2></div>
            <div className="price">
              <div className="price-main"><p className="price-amount"><b className="dots">{MONTHLY_FEE_SEK}</b><span> kr/mån</span></p><p>exkl. moms, obegränsat antal förare</p><p className="price-setup"><strong>{formatSek(SETUP_FEE_SEK)}</strong> i engångsavgift för setup och onboarding, exkl. moms.</p><Link to="/register" className="marketing-button">Prova gratis i {TRIAL_DAYS} dagar</Link><p className="price-note">Inget betalkort under provperioden. Ingen bindningstid.</p></div>
              <div className="price-included"><h3>Det här ingår</h3><ul>{['Planering och körorder', 'Förarapp och tidrapportering', 'Fakturaunderlag och rapporter', 'Kundportal och bokningsförfrågningar', 'Support på svenska'].map(feature => <li key={feature}><Check size={18} aria-hidden="true" />{feature}</li>)}</ul><Link to={priceGuide} className="marketing-text-link">Se hela priset och räkneexempel</Link></div>
            </div>
          </div>
        </section>

        <section className="section"><div className="marketing-container"><div className="invite"><h2>Se hur det passar er arbetsdag.</h2><p>Vi går igenom planering, förarapp och fakturaunderlag tillsammans. Du kan också skapa ett konto och börja prova själv.</p><div className="invite-actions"><Link to="/boka-demo" className="marketing-button">Boka demo</Link><Link to="/register" className="marketing-button marketing-button-outline">Skapa konto</Link></div></div></div></section>
      </main>
      <MarketingFooter />
    </div>
  );
}
