import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CreditCard, ExternalLink, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { TRIAL_DAYS, trialDaysLeft } from '@/lib/trial';
import { formatSek, MONTHLY_FEE_SEK, SETUP_FEE_SEK } from '@/lib/transport-pricing';
import { SUPPLIER, TERMS_PATH } from '@/lib/legal';
import { authRequestSignal } from '@/integrations/supabase/auth-request';
import { trackEventOnce } from '@/lib/analytics';

const STATUS_MAP: Record<string, { label: string; variant: 'default' | 'destructive' | 'outline' | 'secondary' }> = {
  trialing: { label: 'Provperiod', variant: 'secondary' },
  active: { label: 'Aktiv', variant: 'default' },
  pending: { label: 'Väntar på betalning', variant: 'secondary' },
  past_due: { label: 'Förfallen', variant: 'destructive' },
  cancelled: { label: 'Avslutad', variant: 'destructive' },
  canceled: { label: 'Avslutad', variant: 'destructive' },
  incomplete_expired: { label: 'Avslutad', variant: 'destructive' },
  incomplete: { label: 'Väntar på betalning', variant: 'secondary' },
  unpaid: { label: 'Förfallen', variant: 'destructive' },
  paused: { label: 'Pausad', variant: 'secondary' },
};

export default function SubscriptionTab() {
  const { companyId, loading: authLoading } = useAuth();
  const [status, setStatus] = useState('pending');
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [portalLoading, setPortalLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadingRef = useRef(loading);
  useEffect(() => { loadingRef.current = loading; }, [loading]);

  const loadSubscription = useCallback(async () => {
    if (authLoading && !companyId) return;

    if (!companyId) {
      setError('Det finns inget företag kopplat till kontot ännu. Koppla användaren till ett företag för att visa prenumerationen här.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error: companyError } = await supabase
        .from('companies')
        .select('subscription_status, trial_ends_at')
        .eq('id', companyId)
        .abortSignal(authRequestSignal(8000))
        .single();

      if (companyError) {
        setError('Kunde inte hämta prenumerationsstatus just nu. Försök igen.');
        setLoading(false);
        return;
      }

      setStatus(data?.subscription_status || 'pending');
      setTrialEndsAt(data?.trial_ends_at ?? null);

      // Fire Subscription Purchased exactly once per company when the Stripe
      // webhook has flipped status to active. Deduped in localStorage.
      if (data?.subscription_status === 'active' && companyId) {
        trackEventOnce(
          companyId,
          'Subscription Purchased',
          { plan: 'aurora_449', billing_interval: 'monthly' },
          { allowInternal: true },
        );
      }
    } catch {
      setError('Kunde inte hämta prenumerationsstatus just nu. Försök igen.');
    } finally {
      setLoading(false);
    }
  }, [authLoading, companyId]);

  useEffect(() => {
    void loadSubscription();
  }, [loadSubscription]);

  // Safety: if auth stays loading for >5s without companyId, stop spinner
  useEffect(() => {
    if (!authLoading || companyId) return;
    const timer = setTimeout(() => {
      if (loadingRef.current && !companyId) {
        setLoading(false);
        setError('Autentiseringen tog för lång tid. Försök ladda om sidan.');
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, [authLoading, companyId]);

  const startCheckout = ['trialing', 'pending', 'incomplete', 'cancelled', 'canceled', 'incomplete_expired'].includes(status);
  const openPortal = async () => {
    setPortalLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke(startCheckout ? 'create-checkout' : 'stripe-portal', startCheckout ? { body: { companyId } } : undefined);
      if (error || !data?.url) throw new Error('Kunde inte öppna portalen');
      window.location.href = data.url;
    } catch (err) {
      toast.error((err instanceof Error ? err.message : 'Okänt fel') || 'Något gick fel');
      setPortalLoading(false);
    }
  };

  if (loading) {
    return <div role="status" aria-label="Hämtar abonnemang" className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;
  }

  if (error) {
    return (
      <div className="rounded-xl border bg-card p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-full bg-muted p-2">
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <h3 className="font-semibold">Prenumerationen kunde inte visas</h3>
            <p className="text-sm text-muted-foreground">{error}</p>
            {companyId ? (
              <Button variant="outline" size="sm" onClick={() => void loadSubscription()} className="gap-2">
                <RefreshCw className="h-4 w-4" /> Försök igen
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  const statusInfo = STATUS_MAP[status] || STATUS_MAP.pending;
  const trial = status === 'trialing';
  const daysLeft = trialDaysLeft(trialEndsAt);
  const expiry = trialEndsAt && Number.isFinite(daysLeft)
    ? new Date(trialEndsAt).toLocaleString('sv-SE', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Stockholm' })
    : null;

  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-xl border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-lg font-semibold">
            <CreditCard className="h-5 w-5 text-muted-foreground" />
            Aurora Transport
          </h3>
          <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
        </div>
        {trial && (
          <div className="space-y-1 rounded-lg bg-muted p-3 text-sm">
            <p className="font-medium">
              {!expiry ? 'Provperiodens slutdatum saknas' : daysLeft > 0
                ? `${daysLeft} ${daysLeft === 1 ? 'dag' : 'dagar'} kvar av provperioden`
                : 'Provperioden har löpt ut'}
            </p>
            {expiry && daysLeft > 0 && <p>Du kan prova tjänsten till {expiry} svensk tid.</p>}
            <p>Provperioden är gratis i {TRIAL_DAYS} dagar och kräver inget kort. Kontot låses om du inte startar ett abonnemang.</p>
          </div>
        )}
        <div className="space-y-1 text-sm">
          <p><strong className="text-2xl">{formatSek(MONTHLY_FEE_SEK)}</strong> per månad och företag</p>
          <p>Startavgift {formatSek(SETUP_FEE_SEK)} en gång för konfiguration och genomgång.</p>
          <p className="text-muted-foreground">Priserna är exklusive moms. Du ser slutbeloppet innan du godkänner betalningen.</p>
        </div>
        <p className="border-t pt-4 text-sm">
          Obegränsat antal förare ingår, liksom uppdragsplanering, förarapp, tidrapportering, leveransbevis, fakturaunderlag och rapporter.
        </p>
      </div>
      <div className="space-y-3 rounded-xl border bg-card p-5">
        <h3 className="font-semibold">{startCheckout ? 'Starta abonnemang' : 'Hantera abonnemang'}</h3>
        <p className="text-sm">
          {startCheckout ? 'Granska priset och välj betalningsmetod i Stripe.' : 'I Stripe kan du ändra betalningsmetod, visa fakturor eller säga upp abonnemanget.'}
        </p>
        <Button onClick={openPortal} disabled={portalLoading} className="gap-2">
          {portalLoading ? 'Öppnar…' : (
            <>{startCheckout ? 'Till betalning' : 'Öppna Stripe'} <ExternalLink className="h-4 w-4" /></>
          )}
        </Button>
        <p className="text-sm">
          Ingen bindningstid. Du kan säga upp abonnemanget när som helst via Stripe eller mejla{' '}
          <a className="underline" href={`mailto:${SUPPLIER.email}`}>{SUPPLIER.email}</a>.
          Abonnemanget avslutas vid betalperiodens slut. Påbörjad period och startavgift återbetalas inte.
        </p>
        <a className="inline-block text-sm underline" href={TERMS_PATH}>Läs allmänna villkor</a>
      </div>
    </div>
  );
}
