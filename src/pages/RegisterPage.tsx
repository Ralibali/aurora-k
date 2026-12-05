import { useState, useEffect, useRef, useCallback } from 'react';
import { usePageMeta } from '@/lib/use-page-meta';
import { useNavigate, Link, useSearchParams, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Mail, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';
import { MONTHLY_FEE_SEK, SETUP_FEE_SEK, formatSek } from '@/lib/transport-pricing';
import { toast } from 'sonner';
import { requestAuthEmail } from '@/lib/auth-email';
import { trackEventOnce } from '@/lib/analytics';
import { useAuth } from '@/hooks/useAuth';
import { completeCompanyRegistration, getRegistrationDraft, type RegistrationDraft } from '@/features/onboarding/registration-service';
import type { Session } from '@supabase/supabase-js';
import { DPA_PATH, hasAcceptedCurrentTerms, TERMS_PATH, TERMS_VERSION } from '@/lib/legal';

function getPasswordStrength(pw: string): { label: string; pct: number; color: string } {
  let score = 0;
  if (pw.length >= 10) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: 'Svagt', pct: 20, color: 'bg-red-500' };
  if (score <= 2) return { label: 'Okej', pct: 40, color: 'bg-orange-500' };
  if (score <= 3) return { label: 'Bra', pct: 60, color: 'bg-yellow-500' };
  if (score <= 4) return { label: 'Starkt', pct: 80, color: 'bg-emerald-500' };
  return { label: 'Mycket starkt', pct: 100, color: 'bg-emerald-600' };
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const cancelled = searchParams.get('cancelled');
  const { session, companyId, role, loading: authLoading, refreshProfile } = useAuth();

  usePageMeta({
    title: 'Starta gratis provperiod – 14 dagar utan kostnad | Aurora Transport',
    description: 'Skapa konto och testa Aurora Transport gratis i 14 dagar. Inget betalkort krävs. 449 kr/mån efteråt, ingen bindningstid.',
    canonical: 'https://auroratransport.se/register',
    noindex: true,
  });

  const [companyName, setCompanyName] = useState('');
  const [orgNumber, setOrgNumber] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(() => {
    const suggested = typeof location.state?.email === 'string' ? location.state.email.trim() : '';
    return suggested.length <= 254 ? suggested : '';
  });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  // Accounts that accepted at signup are not asked again when finishing a retried registration.
  const termsAlreadyAccepted = hasAcceptedCurrentTerms(session?.user.app_metadata?.terms_acceptance);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmationEmail, setConfirmationEmail] = useState('');
  const [registrationError, setRegistrationError] = useState('');
  const bootstrapBusy = useRef(false);
  const attemptedUser = useRef('');

  const finishRegistration = useCallback(async (current: Session, draft?: RegistrationDraft, termsVersion?: string) => {
    if (bootstrapBusy.current) return;
    bootstrapBusy.current = true;
    setSubmitting(true);
    setRegistrationError('');
    try {
      const registeredCompanyId = await completeCompanyRegistration(current, draft, termsVersion);
      const profile = await refreshProfile();
      if (profile.companyId !== registeredCompanyId || profile.role !== 'admin') throw new Error('Företagskopplingen kunde inte bekräftas. Försök igen.');
      trackEventOnce(registeredCompanyId, 'Trial Started', { plan: 'aurora_449', billing_interval: 'monthly' });
      toast.success('Kontot är klart — din provperiod är igång.');
      navigate('/onboarding', { replace: true });
    } catch (cause) {
      setRegistrationError(cause instanceof Error ? cause.message : 'Registreringen kunde inte slutföras. Försök igen.');
    } finally { bootstrapBusy.current = false; setSubmitting(false); }
  }, [navigate, refreshProfile]);

  useEffect(() => {
    if (!session || authLoading || bootstrapBusy.current) return;
    if (companyId) { navigate(role === 'driver' ? '/driver' : '/admin', { replace: true }); return; }
    const draft = getRegistrationDraft(session.user.user_metadata);
    if (!draft || attemptedUser.current === session.user.id) return;
    attemptedUser.current = session.user.id;
    setCompanyName(draft.companyName); setOrgNumber(draft.orgNr); setFullName(draft.fullName); setPhone(draft.phone);
    if (termsAlreadyAccepted) void finishRegistration(session, draft);
  }, [session, authLoading, companyId, role, navigate, finishRegistration, termsAlreadyAccepted]);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!companyName.trim()) e.companyName = 'Företagsnamn krävs';
    if (!orgNumber.trim()) e.orgNumber = 'Organisationsnummer krävs';
    else if (!/^\d{6}-?\d{4}$/.test(orgNumber.trim())) e.orgNumber = 'Format: XXXXXX-XXXX';
    if (!fullName.trim()) e.fullName = 'Ditt namn krävs';
    if (!phone.trim()) e.phone = 'Telefonnummer krävs';
    if (!session && !email.trim()) e.email = 'E-postadress krävs';
    else if (!session && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = 'Ogiltig e-postadress';
    if (!session && !password) e.password = 'Lösenord krävs';
    else if (!session && password.length < 10) e.password = 'Lösenordet måste vara minst 10 tecken';
    if (!session && new TextEncoder().encode(password).length > 72) e.password = 'Lösenordet får innehålla högst 72 byte';
    if (!session && password !== confirmPassword) e.confirmPassword = 'Lösenorden matchar inte';
    if (!acceptedTerms && !termsAlreadyAccepted) e.terms = 'Godkänn villkoren och personuppgiftsbiträdesavtalet för att skapa kontot';
    setErrors(e);
    const firstError = Object.keys(e)[0];
    if (firstError) window.requestAnimationFrame(() => document.getElementById(firstError === 'terms' ? 'acceptTerms' : firstError)?.focus());
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!validate()) return;
    const draft = { companyName: companyName.trim(), orgNr: orgNumber.trim(), fullName: fullName.trim(), phone: phone.trim() };
    if (session) { await finishRegistration(session, draft, acceptedTerms ? TERMS_VERSION : undefined); return; }
    setRegistrationError('');
    setSubmitting(true);

    try {
      await requestAuthEmail({ type: 'signup', email, password, registration: draft, termsVersion: TERMS_VERSION });
      setConfirmationEmail(email.trim().toLowerCase());
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Registreringen kunde inte skickas. Försök igen.';
      setRegistrationError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const strength = getPasswordStrength(password);

  const resendConfirmation = async () => {
    if (submitting) return;
    setRegistrationError('');
    setSubmitting(true);
    try {
      await requestAuthEmail({ type: 'resend', email: confirmationEmail });
      toast.success('Om registreringen väntar på bekräftelse skickas ett nytt mejl.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Mejlet kunde inte begäras.';
      setRegistrationError(message);
      toast.error(message);
    } finally { setSubmitting(false); }
  };

  if (confirmationEmail && !session) return <AuthShell compact title="Bekräfta din e-post" footer={<Link to="/forgot-password">Återställ lösenord</Link>}>
    <Mail className="auth-success-icon" aria-hidden="true" />
    {registrationError && <p role="alert" className="auth-error mb-5">{registrationError}</p>}
    <div className="space-y-5"><p className="text-sm leading-7 text-[#555]">Om adressen kan registreras skickas en bekräftelselänk till <strong className="break-all text-[#111]">{confirmationEmail}</strong>. Öppna länken för att slutföra registreringen. Provperioden börjar när företaget har skapats.</p><p className="text-sm leading-6 text-[#666]">Har du redan ett konto? Logga in eller återställ ditt lösenord.</p><Button className="auth-submit" disabled={submitting} onClick={() => void resendConfirmation()}>{submitting ? 'Skickar…' : 'Skicka mejlet igen'}</Button><Button asChild variant="outline" className="w-full"><Link to="/login">Jag har bekräftat — logga in</Link></Button></div>
  </AuthShell>;

  const errorFor = (field: string) => ({ 'aria-invalid': Boolean(errors[field]), 'aria-describedby': errors[field] ? `${field}-error` : undefined });
  const fieldError = (field: string) => errors[field] ? <p id={`${field}-error`} className="auth-field-error">{errors[field]}</p> : null;

  return (
    <AuthShell wide title={session ? 'Slutför ditt konto' : 'Testa Aurora i 14 dagar'} description="Inget betalkort behövs. Kontot pausas efter provperioden om du väljer att inte fortsätta." footer={<>Har du redan ett konto? <Link to="/login">Logga in</Link></>}>
      {cancelled && <p className="auth-note mb-5">Betalningen avbröts. Du kan försöka igen.</p>}
      {registrationError && <p role="alert" className="auth-error mb-5">{registrationError}</p>}
      {session && <p className="mb-5 break-all text-sm text-[#666]">Slutför företagsregistreringen för {session.user.email}.</p>}
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {Object.keys(errors).length > 0 && <p role="alert" className="auth-error">Kontrollera de markerade uppgifterna nedan.</p>}
        <fieldset className="auth-group" disabled={submitting}><legend>Företaget</legend><div className="auth-field-grid">
          <div className="auth-field"><Label htmlFor="companyName">Företagsnamn *</Label><Input id="companyName" name="organization" autoComplete="organization" required {...errorFor('companyName')} placeholder="Företagets namn" value={companyName} onChange={e => setCompanyName(e.target.value)} className="auth-input" />{fieldError('companyName')}</div>
          <div className="auth-field"><Label htmlFor="orgNumber">Organisationsnummer *</Label><Input id="orgNumber" name="orgNumber" inputMode="numeric" required {...errorFor('orgNumber')} placeholder="556000-0000" value={orgNumber} onChange={e => setOrgNumber(e.target.value)} className="auth-input" />{fieldError('orgNumber')}</div>
          <div className="auth-field"><Label htmlFor="fullName">Ditt namn *</Label><Input id="fullName" name="name" autoComplete="name" required {...errorFor('fullName')} placeholder="För- och efternamn" value={fullName} onChange={e => setFullName(e.target.value)} className="auth-input" />{fieldError('fullName')}</div>
          <div className="auth-field"><Label htmlFor="phone">Telefonnummer *</Label><Input id="phone" name="tel" type="tel" autoComplete="tel" required {...errorFor('phone')} placeholder="070-123 45 67" value={phone} onChange={e => setPhone(e.target.value)} className="auth-input" />{fieldError('phone')}</div>
        </div></fieldset>
        {!session && <fieldset className="auth-group" disabled={submitting}><legend>Dina inloggningsuppgifter</legend><div className="auth-field-grid">
          <div className="auth-field auth-field-full"><Label htmlFor="email">E-postadress *</Label><Input id="email" name="email" type="email" maxLength={254} inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required {...errorFor('email')} placeholder="namn@foretag.se" value={email} onChange={e => setEmail(e.target.value)} className="auth-input" />{fieldError('email')}</div>
          <div className="auth-field"><Label htmlFor="password">Lösenord *</Label><div className="auth-password"><Input id="password" name="password" autoComplete="new-password" type={showPassword ? 'text' : 'password'} required {...errorFor('password')} placeholder="Minst 10 tecken" value={password} onChange={e => setPassword(e.target.value)} className="auth-input" /><button type="button" aria-label={showPassword ? 'Dölj lösenord' : 'Visa lösenord'} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff /> : <Eye />}</button></div>{password && <div className="auth-strength"><div className="auth-strength-track"><div className={strength.color} style={{ width: `${strength.pct}%` }} /></div><span>{strength.label}</span></div>}{fieldError('password')}</div>
          <div className="auth-field"><Label htmlFor="confirmPassword">Bekräfta lösenord *</Label><Input id="confirmPassword" name="confirmPassword" autoComplete="new-password" type={showPassword ? 'text' : 'password'} required {...errorFor('confirmPassword')} placeholder="Upprepa lösenord" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="auth-input" />{fieldError('confirmPassword')}</div>
        </div></fieldset>}
        {!termsAlreadyAccepted && <div className="space-y-2"><label htmlFor="acceptTerms" className="auth-agreement"><input id="acceptTerms" type="checkbox" checked={acceptedTerms} onChange={event => setAcceptedTerms(event.target.checked)} required aria-invalid={Boolean(errors.terms)} aria-describedby={errors.terms ? 'acceptTerms-error' : undefined} /><span>Jag godkänner Aurora Transports <a href={TERMS_PATH} target="_blank" rel="noopener">allmänna villkor</a> och <a href={DPA_PATH} target="_blank" rel="noopener">personuppgiftsbiträdesavtal</a> för företaget och har rätt att ingå avtalet.</span></label>{errors.terms && <p id="acceptTerms-error" className="auth-field-error">{errors.terms}</p>}</div>}
        <Button type="submit" className="auth-submit" disabled={submitting}>{submitting ? 'Skapar konto…' : session ? 'Slutför registreringen' : 'Starta gratis provperiod'}<ArrowRight size={16} aria-hidden="true" /></Button>
        <p className="auth-note">Efter provperioden: {formatSek(MONTHLY_FEE_SEK)}/mån. Uppstart och onboarding: {formatSek(SETUP_FEE_SEK)}. Alla priser exkl. moms. Ingen bindningstid. <Link to="/#pris">Se hela prislistan.</Link></p>
      </form>
    </AuthShell>
  );
}
