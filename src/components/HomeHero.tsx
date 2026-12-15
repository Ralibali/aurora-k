import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Package, Truck, Users } from 'lucide-react';
import { HomeProductPreview } from '@/components/JuiceProductPreviews';
import { TRIAL_DAYS } from '@/lib/trial';

/** Shared by the live page and its crawlable first paint. */
export function HomeHero({ lang = 'sv', onBookDemo }: { lang?: 'sv' | 'en'; onBookDemo: () => void }) {
  const [email, setEmail] = useState('');
  const navigate = useNavigate();
  const copy = (sv: string, en: string) => lang === 'en' ? en : sv;
  const demoLabel = <>{copy('Boka en demo på 15 minuter', 'Book a 15-minute demo')} <ArrowUpRight size={15} aria-hidden="true" /></>;

  return (
    <section className="hero home-hero" aria-labelledby="home-title">
      <div className="juice-container">
        <div className="hero-center">
          <h1 className="hero-eyebrow" id="home-title">{copy('Transportledningssystem för små åkerier', 'Transport management for small Swedish hauliers')}</h1>
          <p className="hero-title"><span className="hero-line">{copy('Allt ditt åkeri behöver,', 'Your transport business,')}{' '}</span><span className="hero-line">{copy('på ett ställe.', 'in one place.')}</span></p>
          <p className="hero-sub">{copy('Körorder, förare och fakturaunderlag. Samlat, enkelt och alltid nära.', 'Jobs, drivers and invoice records. Connected, clear and always close.')}</p>
          <form className="email-bar" action="/register" onSubmit={event => { event.preventDefault(); navigate('/register', { state: { email: email.trim() } }); }}>
            <label htmlFor="home-trial-email" className="sr-only">{copy('Din e-postadress', 'Your email address')}</label>
            <input id="home-trial-email" type="email" className="email-input" placeholder={copy('Din e-postadress', 'Your email address')} value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" maxLength={254} required />
            <button type="submit" className="email-submit">{copy('Prova gratis', 'Try for free')} <ArrowUpRight size={15} aria-hidden="true" /></button>
          </form>
          <p className="hero-trial-note">{copy(`${TRIAL_DAYS} dagar utan kostnad. Inget betalkort.`, `${TRIAL_DAYS} days free. No credit card. Sign-up and workspace in Swedish.`)}</p>
          <div className="hero-demo-link">{import.meta.env.SSR ? <a href={lang === 'en' ? 'mailto:info@auroramedia.se?subject=Aurora%20Transport%20demo' : '/boka-demo'}>{demoLabel}</a> : <button type="button" onClick={onBookDemo}>{demoLabel}</button>}</div>
          <HomeProductPreview lang={lang} />
          <div className="hero-segments"><span className="segment-mark"><Truck size={18} aria-hidden="true" />{copy('Åkerier', 'Hauliers')}</span><span className="segment-mark"><Package size={18} aria-hidden="true" />{copy('Budföretag', 'Couriers')}</span><span className="segment-mark"><Users size={18} aria-hidden="true" />{copy('Transportbemanning', 'Transport staffing')}</span></div>
          <nav className="feature-tabs" aria-label={copy('Utforska funktionerna', 'Explore the features')}><a className="feature-tab" href="#bokning">{copy('Bokning', 'Booking')}</a><a className="feature-tab" href="#dispatch">{copy('Transportledning', 'Dispatch')}</a><a className="feature-tab" href="#korplan">{copy('Förarappen', 'Driver app')}</a><Link className="feature-tab" to={copy('/tidrapportering-transport', '#korplan')}>{copy('Tidrapportering', 'Time reporting')}</Link><a className="feature-tab" href="#ekonomi">{copy('Fakturering', 'Invoicing')}</a></nav>
        </div>
      </div>
    </section>
  );
}
