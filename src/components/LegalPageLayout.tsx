import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';
import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { usePageMeta } from '@/lib/use-page-meta';
import { DPA_PATH, LEGAL_PROSE_CLASS, SUPPLIER, TERMS_PATH } from '@/lib/legal';

type Props = { title: string; description: string; path: string; updated: string; children: ReactNode };

/** Shared frame for the contract pages so terms, DPA and privacy read as one set. */
export function LegalPageLayout({ title, description, path, updated, children }: Props) {
  usePageMeta({ title: `${title} – Aurora Transport`, description, canonical: `https://auroratransport.se${path}` });
  useBreadcrumbJsonLd(useMemo(() => [
    { name: 'Hem', url: 'https://auroratransport.se/' },
    { name: title, url: `https://auroratransport.se${path}` },
  ], [title, path]));

  return (
    <div className="marketing-page marketing-detail">
      <MarketingHeader />
      <main id="main-content" className={LEGAL_PROSE_CLASS}>
        <h1 className="mb-6 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        <p className="text-sm text-muted-foreground">Gäller från {updated}. {SUPPLIER.name}, org.nr {SUPPLIER.orgNumber}.</p>
        {children}
        <hr />
        <p className="text-sm">
          Avtalsdokument för Aurora Transport: <Link to={TERMS_PATH}>Allmänna villkor</Link> · <Link to={DPA_PATH}>Personuppgiftsbiträdesavtal</Link> · <Link to="/privacy">Integritetspolicy</Link>.
          Frågor: <a href={`mailto:${SUPPLIER.email}`}>{SUPPLIER.email}</a>.
        </p>
      </main>
      <MarketingFooter />
    </div>
  );
}
