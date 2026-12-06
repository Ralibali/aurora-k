import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthShell } from '@/components/auth/AuthShell';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { trackEventOnce } from '@/lib/analytics';
import { CompanyStep } from '@/features/onboarding/CompanyStep';
import { InviteStep } from '@/features/onboarding/InviteStep';
import { FirstAssignmentStep, type FirstAssignmentDraft } from '@/features/onboarding/FirstAssignmentStep';
import { Button } from '@/components/ui/button';
import {
  createOnboardingAssignment,
  finishOnboarding,
  saveOnboardingCompany,
  sendOnboardingInvites,
  type DriverInvite,
} from '@/features/onboarding/onboarding-service';

const emptyAssignment: FirstAssignmentDraft = {
  customerName: '',
  title: '',
  scheduledStart: '',
  pickupAddress: '',
  deliveryAddress: '',
  driverId: '',
};

export default function OnboardingFlow() {
  const navigate = useNavigate();
  const { user, companyId, loading: authLoading, role, error: authError } = useAuth();
  const resolvedCompanyId = companyId;
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [orgNumber, setOrgNumber] = useState('');
  const [loadedCompanyId, setLoadedCompanyId] = useState('');
  const [loadError, setLoadError] = useState('');
  const [submissionError, setSubmissionError] = useState('');
  const [waitingForPayment, setWaitingForPayment] = useState(false);
  const [invites, setInvites] = useState<DriverInvite[]>([{ name: '', email: '' }]);
  const [drivers, setDrivers] = useState<Array<{ id: string; full_name: string }>>([]);
  const [assignment, setAssignment] = useState<FirstAssignmentDraft>(emptyAssignment);
  const [assignmentCreated, setAssignmentCreated] = useState(false);

  const checkoutReturn = searchParams.get('checkout') === 'success';
  const loadCompany = useCallback(async () => {
    if (!companyId || authLoading) return;
    setLoadError('');
    try {
      const { data, error } = await supabase.from('companies').select('name, org_nr, onboarding_completed, subscription_status').eq('id', companyId).single();
      if (error || !data) { setLoadError('Företagsuppgifterna kunde inte hämtas. Försök igen.'); return; }
      if (checkoutReturn && data.subscription_status !== 'active') { setWaitingForPayment(true); return; }
      setWaitingForPayment(false);
      if (data.onboarding_completed) { navigate('/admin', { replace: true }); return; }
      setCompanyName(data.name); setOrgNumber(data.org_nr || '');
      const savedStep = Number(sessionStorage.getItem(`onboarding:${companyId}:step`) || 1);
      setStep([1, 2, 3].includes(savedStep) ? savedStep : 1);
      setLoadedCompanyId(companyId);
    } catch { setLoadError('Företagsuppgifterna kunde inte hämtas. Försök igen.'); }
  }, [companyId, authLoading, checkoutReturn, navigate]);
  useEffect(() => { void loadCompany(); }, [loadCompany]);
  useEffect(() => {
    if (!waitingForPayment) return;
    let attempts = 0;
    const timer = window.setInterval(() => { if (++attempts >= 10) window.clearInterval(timer); void loadCompany(); }, 3000);
    return () => window.clearInterval(timer);
  }, [waitingForPayment, loadCompany]);
  useEffect(() => { if (loadedCompanyId) sessionStorage.setItem(`onboarding:${loadedCompanyId}:step`, String(step)); }, [step, loadedCompanyId]);

  // Fire signup + trial events exactly once per company when the user returns
  // from a successful Stripe Checkout session. We only rely on the presence of
  // the `?checkout=success` query param that the create-checkout function sets.
  useEffect(() => {
    if (searchParams.get('checkout') !== 'success') return;
    if (!resolvedCompanyId) return;
    trackEventOnce(resolvedCompanyId, 'Signup Completed', { source: 'onboarding', role: 'admin' });
  }, [searchParams, resolvedCompanyId]);

  const refreshDrivers = useCallback(() => {
    if (!resolvedCompanyId) return;
    void supabase.from('profiles').select('id, full_name').eq('company_id', resolvedCompanyId).eq('role', 'driver').order('full_name')
      .then(({ data, error }) => {
        if (error) toast.error('Kunde inte ladda chaufförer');
        setDrivers((data ?? []).filter(driver => Boolean(driver.full_name)) as Array<{ id: string; full_name: string }>);
      });
  }, [resolvedCompanyId]);
  useEffect(() => { if (step === 3) refreshDrivers(); }, [step, refreshDrivers]);

  const progress = useMemo(() => [1, 2, 3], []);

  const complete = async () => {
    if (!resolvedCompanyId) return;
    await finishOnboarding(resolvedCompanyId);
    sessionStorage.removeItem(`onboarding:${resolvedCompanyId}:step`);
    toast.success('Kontot är klart att använda');
    navigate('/admin', { replace: true });
  };

  const saveCompany = async () => {
    if (submitting) return;
    if (!resolvedCompanyId) return toast.error('Företaget är inte kopplat till kontot ännu');
    setSubmissionError('');
    setSubmitting(true);
    try {
      await saveOnboardingCompany(resolvedCompanyId, companyName, orgNumber);
      setStep(2);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Företagsuppgifterna kunde inte sparas';
      setSubmissionError(message); toast.error(message);
    } finally { setSubmitting(false); }
  };

  const sendInvites = async () => {
    if (submitting) return;
    if (!resolvedCompanyId) return toast.error('Företaget saknas');
    setSubmissionError('');
    const valid = invites.filter(invite => invite.email.trim());
    if (!valid.length) return setStep(3);
    setSubmitting(true);
    try {
      const result = await sendOnboardingInvites({
        companyId: resolvedCompanyId,
        companyName: companyName.trim() || 'Ditt företag',
        adminName: user?.user_metadata?.full_name || 'Administratören',
        invites: valid,
      });
      if (result.sent.length) toast.success(`${result.sent.length} inbjudan${result.sent.length === 1 ? '' : 'ar'} skickades`);
      if (result.failed.length) {
        setInvites(result.failed.map(({ name, email }) => ({ name, email })));
        const message = `${result.failed.length} inbjudan${result.failed.length === 1 ? '' : 'ar'} misslyckades och ligger kvar för nytt försök`;
        setSubmissionError(message); toast.error(message);
        return;
      }
      setStep(3);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Inbjudningarna kunde inte skickas';
      setSubmissionError(message); toast.error(message);
    } finally { setSubmitting(false); }
  };

  const createAssignment = async () => {
    if (submitting) return;
    if (!resolvedCompanyId) return toast.error('Företaget saknas');
    setSubmissionError('');
    setSubmitting(true);
    try {
      if (!assignmentCreated) {
        await createOnboardingAssignment({ companyId: resolvedCompanyId, ...assignment });
        setAssignmentCreated(true);
      }
      await complete();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Uppdraget kunde inte skapas';
      setSubmissionError(message); toast.error(message);
    } finally { setSubmitting(false); }
  };

  const finishWithoutAssignment = async () => {
    if (submitting) return;
    if (!resolvedCompanyId) return toast.error('Företaget saknas');
    setSubmissionError('');
    setSubmitting(true);
    try { await complete(); }
    catch (error: unknown) { const message = error instanceof Error ? error.message : 'Onboardingen kunde inte slutföras'; setSubmissionError(message); toast.error(message); }
    finally { setSubmitting(false); }
  };

  if (authLoading) return <AuthShell compact title="Kom igång med Aurora"><p role="status" className="text-sm text-muted-foreground">Hämtar kontot…</p></AuthShell>;
  if (!user) return <Navigate to="/login" replace />;
  if (authError) return <Navigate to="/admin" replace />;
  if (!resolvedCompanyId) return <Navigate to="/register" replace />;
  if (role !== 'admin') return <Navigate to="/driver" replace />;
  if (waitingForPayment || loadError) return <AuthShell compact title={waitingForPayment ? 'Vi bekräftar betalningen' : 'Företaget kunde inte hämtas'}><div className="space-y-5"><p role={loadError ? 'alert' : 'status'} className={loadError ? 'auth-error' : 'auth-note'}>{loadError || 'Bekräftelsen kan ta en stund. Du behöver inte betala igen.'}</p><Button className="auth-submit" onClick={() => void loadCompany()}>Kontrollera igen</Button></div></AuthShell>;
  if (loadedCompanyId !== resolvedCompanyId) return <AuthShell compact title="Kom igång med Aurora"><p role="status" className="text-sm text-muted-foreground">Hämtar företagsuppgifterna…</p></AuthShell>;

  return (
    <AuthShell compact wide title="Kom igång med Aurora" description="Tre steg till er första arbetsdag.">
        <ol className="auth-progress" aria-label="Registreringens steg">{progress.map(value => <li key={value} aria-current={value === step ? 'step' : undefined} data-complete={value < step}><span>{value}</span>{['Företag', 'Förare', 'Första uppdraget'][value - 1]}</li>)}</ol>
        {submissionError && <p role="alert" className="auth-error mb-5">{submissionError}</p>}
        <div>
          {step === 1 && <CompanyStep name={companyName} orgNumber={orgNumber} email={user?.email || ''} submitting={submitting} onNameChange={setCompanyName} onOrgNumberChange={setOrgNumber} onSubmit={saveCompany} />}
          {step === 2 && <InviteStep invites={invites} submitting={submitting} onChange={(index, field, value) => setInvites(rows => rows.map((row, rowIndex) => rowIndex === index ? { ...row, [field]: value } : row))} onAdd={() => setInvites(rows => [...rows, { name: '', email: '' }])} onRemove={index => setInvites(rows => rows.filter((_, rowIndex) => rowIndex !== index))} onSubmit={sendInvites} onSkip={() => { setSubmissionError(''); setStep(3); }} />}
          {step === 3 && <FirstAssignmentStep draft={assignment} drivers={drivers} submitting={submitting} onRefreshDrivers={refreshDrivers} onChange={(field, value) => setAssignment(current => ({ ...current, [field]: value }))} onSubmit={createAssignment} onSkip={finishWithoutAssignment} />}
        </div>
    </AuthShell>
  );
}
