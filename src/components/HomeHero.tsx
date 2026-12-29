import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HomeProductPreview } from '@/components/ProductPreviews';
import { TRIAL_DAYS } from '@/lib/trial';

/** Shared by the live page and its crawlable first paint. */
export function HomeHero({ lang = 'sv', onBookDemo }: { lang?: 'sv' | 'en'; onBookDemo: () => void }) {
  const [email, setEmail] = useState('');
  const navigate = useNavigate();
  const copy = (sv: string, en: string) => lang === 'en' ? en : sv;
  const demoLabel = copy('Boka en demo på 15 minuter', 'Book a 15-minute demo');

  return (
    <section className="hero" aria-labelledby="home-title">
      <div className="marketing-container">
        <div className="hero-top">
          <div>
            <h1 className="hero-topic" id="home-title">{copy('Transportledningssystem för små åkerier', 'Transport management for small Swedish hauliers')}</h1>
            <p className="hero-title"><span>{copy('Allt ditt åkeri behöver,', 'Your transport business,')}{' '}</span><span>{copy('på ett ställe.', 'in one place.')}</span></p>
          </div>
          <div className="hero-start">
            <p className="hero-sub">{copy('Körorder, förare och fakturaunderlag. Samlat, enkelt och alltid nära.', 'Jobs, drivers and invoice records. Connected, clear and always close.')}</p>
            <form className="email-bar" action="/register" onSubmit={event => { event.preventDefault(); navigate('/register', { state: { email: email.trim() } }); }}>
              <label htmlFor="home-trial-email" className="sr-only">{copy('Din e-postadress', 'Your email address')}</label>
              <input id="home-trial-email" type="email" placeholder={copy('Din e-postadress', 'Your email address')} value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" maxLength={254} required />
              <button type="submit">{copy('Prova gratis', 'Try for free')}</button>
            </form>
            <p className="hero-note">{copy(`${TRIAL_DAYS} dagar utan kostnad. Inget betalkort.`, `${TRIAL_DAYS} days free. No credit card. Sign-up and workspace in Swedish.`)}</p>
            {import.meta.env.SSR ? <a className="marketing-text-link" href={lang === 'en' ? 'mailto:info@auroramedia.se?subject=Aurora%20Transport%20demo' : '/boka-demo'}>{demoLabel}</a> : <button type="button" className="marketing-text-link" onClick={onBookDemo}>{demoLabel}</button>}
          </div>
        </div>
        <HomeProductPreview lang={lang} />
        <nav className="pills" aria-label={copy('Utforska funktionerna', 'Explore the features')}><a href="#bokning">{copy('Bokning', 'Booking')}</a><a href="#dispatch">{copy('Transportledning', 'Dispatch')}</a><a href="#korplan">{copy('Förarappen', 'Driver app')}</a>{lang === 'sv' && <a href="#containrar">Containrar</a>}<Link to={copy('/tidrapportering-transport', '#korplan')}>{copy('Tidrapportering', 'Time reporting')}</Link><a href="#ekonomi">{copy('Fakturering', 'Invoicing')}</a></nav>
      </div>
    </section>
  );
}
