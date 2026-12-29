import { Link, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { AuroraBrand } from '@/components/AuroraBrand';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useAuth } from '@/hooks/useAuth';
import { type Lang } from '@/i18n/landing';
import { priceGuide, buyerGuide } from '@/content/buyer-comparisons';

type MarketingHeaderProps = { lang?: Lang; onBookDemo?: () => void };

export function MarketingHeader({ lang = 'sv', onBookDemo }: MarketingHeaderProps) {
  const { pathname } = useLocation();
  const { user, role, isPlatformAdmin } = useAuth();
  const copy = (sv: string, en: string) => lang === 'en' ? en : sv;
  const home = lang === 'en' ? '/en' : '/';
  const isHome = pathname === home || pathname === '/en/book';
  const dashboardPath = user ? (isPlatformAdmin ? '/platform' : role === 'driver' ? '/driver' : '/admin') : '/login';
  const dashboardLabel = user ? copy('Öppna arbetsytan', 'Workspace (Swedish)') : copy('Logga in', 'Log in (Swedish)');
  const demoPath = lang === 'en' ? '/en/book' : '/boka-demo';
  const links = [
    { label: copy('Funktioner', 'Features'), path: `${isHome ? '' : home}#funktioner`, anchor: true },
    ...(lang === 'sv' ? [{ label: 'Containrar', path: '/program-containeruthyrning' }] : []),
    { label: copy('Så fungerar det', 'How it works'), path: `${isHome ? '' : home}#flode`, anchor: true },
    { label: copy('Pris', 'Pricing'), path: lang === 'en' ? `${isHome ? '' : home}#pris` : priceGuide, anchor: lang === 'en' },
    lang === 'sv' ? { label: 'Kunskapsbank', path: '/blogg' } : { label: 'FAQ', path: '#faq', anchor: true },
  ];
  const action = () => onBookDemo && !import.meta.env.SSR
    ? <button type="button" className="marketing-button" onClick={onBookDemo}>{copy('Boka demo', 'Book a demo')}</button>
    : <Link to={demoPath} className="marketing-button">{copy('Boka demo', 'Book a demo')}</Link>;

  return (
    <header className="marketing-header">
      <a className="marketing-skip-link" href="#main-content">{copy('Till innehållet', 'Skip to content')}</a>
      <div className="marketing-container marketing-header-row">
        <Link className="marketing-brand-link" to={home} aria-label={copy('Aurora Transport – startsida', 'Aurora Transport – home')}><AuroraBrand tone="inverse" /></Link>
        <nav className="marketing-desktop-nav" aria-label={copy('Huvudmeny', 'Main navigation')}>
          {links.map(item => item.anchor ? <a key={item.path} href={item.path}>{item.label}</a> : <Link key={item.path} to={item.path} aria-current={pathname === item.path ? 'page' : undefined}>{item.label}</Link>)}
        </nav>
        <div className="marketing-header-actions">
          <Link className="marketing-language" to={lang === 'sv' ? '/en' : '/'} hrefLang={lang === 'sv' ? 'en' : 'sv'} aria-label={lang === 'sv' ? 'Read in English' : 'Läs på svenska'}>{lang === 'sv' ? 'EN' : 'SV'}</Link>
          <Link className="marketing-login" to={dashboardPath}>{dashboardLabel}</Link>
          {action()}
        </div>
        <Sheet>
          <SheetTrigger asChild><button type="button" className="marketing-menu-trigger" aria-label={copy('Öppna meny', 'Open menu')}><Menu size={21} aria-hidden="true" /><span>{copy('Meny', 'Menu')}</span></button></SheetTrigger>
          <SheetContent side="right" className="marketing-mobile-menu" closeLabel={copy('Stäng', 'Close')} lang={lang}>
            <SheetHeader><SheetTitle><AuroraBrand tone="inverse" /></SheetTitle><SheetDescription className="sr-only">{copy('Navigera på Aurora Transport', 'Navigate Aurora Transport')}</SheetDescription></SheetHeader>
            <nav aria-label={copy('Mobilmeny', 'Mobile navigation')}>
              {links.map(item => <SheetClose asChild key={item.path}>{item.anchor ? <a href={item.path}>{item.label}</a> : <Link to={item.path} aria-current={pathname === item.path ? 'page' : undefined}>{item.label}</Link>}</SheetClose>)}
              <SheetClose asChild><Link to={copy('/kontakt', 'mailto:info@auroramedia.se')}>{copy('Kontakt', 'Contact')}</Link></SheetClose>
              <SheetClose asChild><Link to={dashboardPath}>{dashboardLabel}</Link></SheetClose>
              <SheetClose asChild><Link to={lang === 'sv' ? '/en' : '/'} hrefLang={lang === 'sv' ? 'en' : 'sv'}>{lang === 'sv' ? 'English' : 'Svenska'}</Link></SheetClose>
            </nav>
            <SheetClose asChild>{action()}</SheetClose>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

/** SaaSkatalogen checks this link in the served HTML. Keep the href and leave out rel="nofollow". */
function SaasKatalogenBadge() {
  return (
    <a href="https://saaskatalogen.se/saas/auroratransport" style={{ display: 'inline-flex', alignItems: 'center', gap: 9, padding: '8px 12px', border: '1px solid #e7e4de', background: '#fff', color: '#0a121e', fontFamily: 'system-ui,-apple-system,sans-serif', textDecoration: 'none' }}>
      <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" fill="#3d34e0" />
        <rect x="8" y="9" width="16" height="3.6" fill="#fff" />
        <rect x="8" y="15.2" width="11" height="3.6" fill="#fff" opacity=".7" />
        <rect x="8" y="21.4" width="7" height="3.6" fill="#f59e0b" />
      </svg>
      <span style={{ display: 'grid', gap: 2 }}>
        <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: '.11em', textTransform: 'uppercase', color: '#566274' }}>Listad på</span>
        <span style={{ fontSize: 13, fontWeight: 700, lineHeight: 1 }}>SaaSkatalogen.se</span>
      </span>
    </a>
  );
}

export function MarketingFooter({ lang = 'sv' }: { lang?: Lang }) {
  const copy = (sv: string, en: string) => lang === 'en' ? en : sv;
  return (
    <footer className="marketing-footer">
      <div className="marketing-container marketing-footer-main">
        <div className="marketing-footer-brand"><Link to={lang === 'en' ? '/en' : '/'} aria-label={copy('Aurora Transport – startsida', 'Aurora Transport – home')}><AuroraBrand tone="inverse" /></Link><p>{copy('Ordning på körningarna.\nUtrymme för resten.', 'Your working day, in order.\nRoom for everything else.')}</p><a href="mailto:info@auroramedia.se">info@auroramedia.se</a><div style={{ marginTop: 16 }}><SaasKatalogenBadge /></div></div>
        <nav aria-label={copy('Produkten', 'Product')}><h3>{copy('Produkten', 'Product')}</h3><Link to={copy('/tjanster', '#funktioner')}>{copy('Alla funktioner', 'All features')}</Link><Link to={copy('/transportplanering', '#dispatch')}>{copy('Transportplanering', 'Transport planning')}</Link><Link to={copy('/kororder-app', '#korplan')}>{copy('Körorder i appen', 'Mobile job orders')}</Link><Link to={copy('/tidrapportering-transport', '#korplan')}>{copy('Tidrapportering', 'Time reporting')}</Link>{lang === 'sv' && <><Link to="/digital-foljesedel">Digital följesedel</Link><Link to="/fortnox">Fakturautkast i Fortnox</Link></>}<Link to={lang === 'en' ? '/en#pris' : priceGuide}>{copy('Pris', 'Pricing')}</Link></nav>
        {lang === 'sv' && <nav aria-label="För er verksamhet"><h3>För er verksamhet</h3><Link to="/akeri-system">Åkerisystem</Link><Link to="/budtjanst-app">App för budtjänst</Link><Link to="/program-containeruthyrning">Containeruthyrning</Link><Link to="/transportbemanning">Transportbemanning</Link><Link to="/dispatch-system">Dispatchsystem</Link></nav>}
        <nav aria-label={copy('Lär dig mer', 'Learn more')}><h3>{copy('Lär dig mer', 'Learn more')}</h3><Link to={copy('/blogg', '#faq')}>{copy('Kunskapsbank', 'FAQ')}</Link>{lang === 'sv' && <><Link to="/transportledningssystem">Vad är ett transportledningssystem?</Link><Link to="/fraktsedel-mall">Mall för fraktsedel</Link><Link to="/foljesedel-mall">Mall för följesedel</Link></>}<Link to={lang === 'sv' ? buyerGuide : '#flode'}>{copy('Jämför systemen', 'Getting started')}</Link><Link to={copy('/om-oss', '#om-aurora')}>{copy('Om Aurora', 'About Aurora')}</Link><Link to={copy('/kontakt', 'mailto:info@auroramedia.se')}>{copy('Kontakt', 'Contact')}</Link><Link to={lang === 'en' ? '/en/book' : '/boka-demo'}>{copy('Boka en demo', 'Book a demo')}</Link></nav>
      </div>
      <div className="marketing-container marketing-footer-bottom"><p>© {new Date().getFullYear()} Aurora Media AB · 559272-0220</p><nav aria-label={copy('Avtal och integritet', 'Terms and privacy')}><Link to="/privacy">{copy('Integritetspolicy', 'Privacy policy (Swedish)')}</Link><Link to="/villkor">{copy('Villkor', 'Terms (Swedish)')}</Link><Link to="/personuppgiftsbitradesavtal">{copy('Personuppgiftsbiträdesavtal', 'Data processing agreement (Swedish)')}</Link></nav></div>
    </footer>
  );
}
