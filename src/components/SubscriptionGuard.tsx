import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AlertTriangle, Lock, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { AuroraBrand } from '@/components/AuroraBrand';
import { Button } from '@/components/ui/button';
import {
  normalizeSubscriptionStatus,
  type RawSubscriptionStatus,
  type SubscriptionViewStatus,
} from '@/lib/subscription-status';
import { formatSek, MONTHLY_FEE_SEK, SETUP_FEE_SEK } from '@/lib/transport-pricing';
import { trialDaysLeft } from '@/lib/trial';

function AccountCard({ icon, title, text, action, actionLabel, busy }: {
  icon: React.ReactNode;
  title: string;
  text: string;
  action: () => void;
  actionLabel: string;
  busy: boolean;
}) {
  const { signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const leave = async () => {
    setSigningOut(true);
    try { await signOut(); }
    catch { toast.error('Utloggningen misslyckades. Försök igen.'); }
    finally { setSigningOut(false); }
  };
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-8 bg-background p-4">
      <AuroraBrand />
      <div className="w-full max-w-md rounded-[28px] border bg-card p-6 text-center sm:p-8">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-muted">{icon}</div>
        <h1 className="mb-2 text-xl font-semibold leading-snug">{title}</h1>
        <p className="mb-6 text-sm text-muted-foreground">{text}</p>
        <Button size="lg" onClick={action} className="w-full" disabled={busy}>{busy ? 'Laddar…' : actionLabel}</Button>
        <a href="/#pris" className="mt-3 inline-block text-sm text-primary underline underline-offset-4">Prislista och uppstartsavgift</a>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button variant="ghost" disabled={signingOut} onClick={() => void leave()}>{signingOut ? 'Loggar ut…' : 'Logga ut'}</Button>
          <Button asChild variant="link"><Link to="/kontakt">Kontakta support</Link></Button>
        </div>
      </div>
    </div>
  );
}

export function SubscriptionGuard({ children }: { children: React.ReactNode }) {
  const { companyId, loading: authLoading } = useAuth();
  const [status, setStatus] = useState<SubscriptionViewStatus>(null);
  const [rawStatus, setRawStatus] = useState<RawSubscriptionStatus>(null);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  const loadStatus = useCallback(async () => {
    if (authLoading) return;
    if (!companyId) { setLoading(false); return; }
    setLoadError(false);
    setLoading(true);
    try {
      const { data, error } = await supabase.from('companies').select('subscription_status, trial_ends_at').eq('id', companyId).single();
      if (error) throw error;
      const raw = (data?.subscription_status ?? null) as RawSubscriptionStatus;
      setRawStatus(raw);
      setTrialEndsAt(data?.trial_ends_at ?? null);
      setStatus(normalizeSubscriptionStatus(raw));
    } catch (error) {
      console.error('[SubscriptionGuard] Failed to load status', error);
      setLoadError(true);
    } finally { setLoading(false); }
  }, [authLoading, companyId]);

  useEffect(() => { void loadStatus(); }, [loadStatus]);

  const redirect = async (functionName: 'stripe-portal' | 'create-checkout') => {
    setRedirecting(true);
    try {
      const options = functionName === 'create-checkout' ? { body: { companyId } } : undefined;
      const { data, error } = await supabase.functions.invoke(functionName, options);
      if (error || !data?.url) throw error || new Error('Ingen betalningslänk returnerades');
      window.location.assign(data.url);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Betalningssidan kunde inte öppnas');
      setRedirecting(false);
    }
  };

  if (loading || authLoading) return <div className="flex min-h-screen items-center justify-center bg-background"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" /></div>;
  if (!companyId) return <Navigate to="/onboarding" replace />;
  if (loadError || status === null) return <AccountCard icon={<AlertTriangle className="h-7 w-7 text-destructive" />} title="Kunde inte verifiera kontot" text="Kontostatusen kunde inte hämtas. Försök igen innan du fortsätter." action={() => void loadStatus()} actionLabel="Försök igen" busy={loading} />;

  // Provperiod: full tillgång medan den pågår, automatiskt låst när den tar slut.
  if (rawStatus === 'trialing') {
    const daysLeft = trialDaysLeft(trialEndsAt);
    if (daysLeft <= 0) {
      return <AccountCard icon={<Lock className="h-7 w-7" />} title="Provperioden har löpt ut" text={`För att fortsätta betalar du ${formatSek(MONTHLY_FEE_SEK)} per månad och en startavgift på ${formatSek(SETUP_FEE_SEK)}. Moms tillkommer.`} action={() => void redirect('create-checkout')} actionLabel="Till betalning" busy={redirecting} />;
    }
    return (
      <>
        <div className="admin-account-notice flex flex-wrap items-center justify-between gap-3 border-b border-info/30 bg-info/10 px-5 py-3 text-sm text-info md:px-9">
          <div>
            <span className="flex items-center gap-2"><AlertTriangle className="h-4 w-4" />Provperiod: {daysLeft} {daysLeft === 1 ? 'dag' : 'dagar'} kvar</span>
            <p className="mt-1 text-xs">Vid köp {formatSek(MONTHLY_FEE_SEK)}/mån och {formatSek(SETUP_FEE_SEK)} i startavgift exkl. moms.</p>
          </div>
          <Button variant="outline" size="sm" disabled={redirecting} onClick={() => void redirect('create-checkout')}>Uppgradera nu</Button>
        </div>
        {children}
      </>
    );
  }

  if (status === 'active') return <>{children}</>;
  if (status === 'past_due') return <><div className="admin-account-notice flex flex-wrap items-center justify-between gap-3 border-b border-warning/30 bg-warning/10 px-5 py-3 text-sm text-warning md:px-9"><span className="flex items-center gap-2"><AlertTriangle className="h-4 w-4" />Betalningen misslyckades. Uppdatera betalningsmetoden.</span><Button variant="outline" size="sm" disabled={redirecting} onClick={() => void redirect('stripe-portal')}>Hantera betalning</Button></div>{children}</>;
  if (status === 'paused') return <AccountCard icon={<Lock className="h-7 w-7" />} title="Prenumerationen är pausad" text="Öppna betalningsportalen för att återuppta tjänsten." action={() => void redirect('stripe-portal')} actionLabel="Hantera prenumeration" busy={redirecting} />;
  if (status === 'cancelled') return <AccountCard icon={<XCircle className="h-7 w-7 text-destructive" />} title="Prenumerationen är avslutad" text="Starta en ny prenumeration för att använda Aurora Transport igen." action={() => void redirect('create-checkout')} actionLabel="Återaktivera" busy={redirecting} />;
  return <AccountCard icon={<Lock className="h-7 w-7" />} title="Slutför betalningen" text="Kontot är skapat men betalningen är inte slutförd." action={() => void redirect('create-checkout')} actionLabel="Slutför betalning" busy={redirecting} />;
}
