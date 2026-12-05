import { MarketingHeader, MarketingFooter } from '@/components/MarketingChrome';
import { Link } from 'react-router-dom';
import { usePageMeta } from '@/lib/use-page-meta';
import { useBreadcrumbJsonLd } from '@/lib/breadcrumb-jsonld';
import { useMemo } from 'react';
import { Truck, ArrowLeft, Mail, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LeadForm } from '@/components/LeadForm';

export default function ContactPage() {
  usePageMeta({
    title: 'Kontakta oss – Aurora Transport',
    description: 'Intresserad av Aurora Transport? Fyll i formuläret så kontaktar vi dig för en personlig demo och genomgång.',
    canonical: 'https://auroratransport.se/kontakt',
    ogImage: 'https://auroratransport.se/og-image.png',
  });

  useBreadcrumbJsonLd(useMemo(() => [
    { name: 'Hem', url: 'https://auroratransport.se/' },
    { name: 'Kontakt', url: 'https://auroratransport.se/kontakt' },
  ], []));

  return (
    <div className="marketing-page marketing-detail">
      {/* Simple navbar */}
      <MarketingHeader />

      <main id="main-content" className="max-w-5xl mx-auto px-4 sm:px-6 py-12 md:py-20">
        <div className="grid md:grid-cols-5 gap-12">
          {/* Left column — info */}
          <div className="md:col-span-2 space-y-6">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                Kontakta oss
              </h1>
              <p className="mt-3 text-muted-foreground">
                Vill du veta mer om hur Aurora Transport kan effektivisera er transportverksamhet?
                Fyll i formuläret eller mejla info@auroramedia.se så kontaktar vi dig.
              </p>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="h-4 w-4 text-primary mt-0.5" />
                <div>
                  <p className="font-medium text-foreground">E-post</p>
                  <a href="mailto:info@auroramedia.se" className="text-muted-foreground hover:text-foreground">info@auroramedia.se</a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-primary mt-0.5" />
                <div>
                  <p className="font-medium text-foreground">Kontor</p>
                  <p className="text-muted-foreground">Linköping, Sverige</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-primary/5 border border-primary/10 p-4">
              <p className="text-sm font-medium text-foreground">Vad händer sedan?</p>
              <ol className="mt-2 space-y-1.5 text-xs text-muted-foreground list-decimal list-inside">
                <li>Vi kontaktar dig inom 24 timmar</li>
                <li>Personlig genomgång av systemet</li>
                <li>Vi hjälper dig komma igång</li>
              </ol>
            </div>
          </div>

          {/* Right column — form */}
          <div className="md:col-span-3">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8">
              <h2 className="text-lg font-semibold text-foreground mb-1">Intresseanmälan</h2>
              <p className="text-sm text-muted-foreground mb-6">Alla fält markerade med * är obligatoriska.</p>
              <LeadForm />
            </div>
          </div>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
