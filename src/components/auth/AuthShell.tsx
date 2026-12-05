import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AuroraBrand } from '@/components/AuroraBrand';
import './auth-shell.css';

type AuthShellProps = {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  compact?: boolean;
};

export function AuthShell({ title, description, children, footer, wide = false, compact = false }: AuthShellProps) {
  return (
    <div className={`auth-shell${wide ? ' auth-shell-wide' : ''}${compact ? ' auth-shell-compact' : ''}`}>
      <header className="auth-header">
        <Link to="/" aria-label="Aurora Transport, startsidan"><AuroraBrand /></Link>
        <Link to="/" className="auth-back"><ArrowLeft size={16} aria-hidden="true" />Till startsidan</Link>
      </header>
      <main className="auth-grid">
        {!compact && <aside className="auth-story" aria-label="Aurora Transport">
          <p className="auth-eyebrow">Från första uppdrag till klart</p>
          <h2>Arbetsdagen.<br />På ett ställe.</h2>
          <p className="auth-story-copy">Planera körningarna, håll kontakten med förarna och samla underlaget till fakturan.</p>
          <ol className="auth-steps">
            <li><span>01</span><div><strong>Planera</strong><p>Samla uppdrag, kunder och förare.</p></div></li>
            <li><span>02</span><div><strong>Kör</strong><p>Föraren har nästa uppdrag i mobilen.</p></div></li>
            <li><span>03</span><div><strong>Följ upp</strong><p>Tidrapporter och fakturaunderlag samlat.</p></div></li>
          </ol>
          <p className="auth-story-note">Aurora Transport · Utvecklat för transportvardagen</p>
        </aside>}
        <section className="auth-panel" aria-labelledby="auth-title">
          <div className="auth-heading"><h1 id="auth-title">{title}</h1>{description && <p>{description}</p>}</div>
          {children}
          {footer && <div className="auth-panel-footer">{footer}</div>}
        </section>
      </main>
      <footer className="auth-footer"><span>© {new Date().getFullYear()} Aurora Transport</span><Link to="/privacy">Integritetspolicy</Link></footer>
    </div>
  );
}
