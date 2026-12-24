import { useState, useEffect } from 'react';
import { usePageMeta } from '@/lib/use-page-meta';
import { useAuth } from '@/hooks/useAuth';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

interface Invitation {
  id: string;
  email: string;
  name: string | null;
  company_id: string;
  company_name?: string;
}
export default function JoinPage() {
  usePageMeta({ title: 'Gå med | Aurora Transport', description: '', canonical: 'https://auroratransport.se/join', noindex: true });
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const { refreshProfile } = useAuth();

  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submissionError, setSubmissionError] = useState('');

  useEffect(() => {
    if (!token) {
      setError('Ingen inbjudningslänk hittades.');
      setLoading(false);
      return;
    }

    (async () => {
      // Look up invitation securely via RPC
      const { data, error: fetchError } = await supabase
        .rpc('lookup_invitation_by_token', { p_token: token });

      if (fetchError || !data) {
        setError('Inbjudan har redan använts eller är ogiltig.');
        setLoading(false);
        return;
      }

      const inv = data as { id: string; email: string; name: string | null; company_id: string };

      // Get company name (will work after sign-up, but try anyway)
      let companyName = 'Okänt företag';
      try {
        const { data: company } = await supabase
          .from('companies')
          .select('name')
          .eq('id', inv.company_id)
          .single();
        if (company?.name) companyName = company.name;
      } catch {
        // Företagsnamn är inte kritiskt — fortsätt med fallback.
      }

      setInvitation({
        ...inv,
        company_name: companyName,
      });
      setName(inv.name || '');
      setLoading(false);
    })();
  }, [token]);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Namn krävs';
    if (!password) e.password = 'Lösenord krävs';
    else if (password.length < 8) e.password = 'Minst 8 tecken';
    if (password !== confirmPassword) e.confirmPassword = 'Lösenorden matchar inte';
    setFormErrors(e);
    const firstError = Object.keys(e)[0];
    if (firstError) window.requestAnimationFrame(() => document.getElementById(`join-${firstError}`)?.focus());
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !validate() || !invitation) return;
    setSubmissionError('');
    setSubmitting(true);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('join-driver', {
        body: { token, name, password },
      });

      if (fnError) {
        const details = await fnError.context?.json?.().catch(() => null);
        throw new Error(details?.error || 'Inbjudan kunde inte accepteras. Försök igen.');
      }
      if (data?.error) throw new Error(data.error);

      // Set session from the response
      if (data?.session) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        });
        if (sessionError) throw sessionError;
      } else {
        throw new Error('Kontot är skapat. Logga in med din e-post och ditt lösenord.');
      }

      await refreshProfile();

      toast.success('Välkommen! Ditt konto är skapat.');
      navigate('/driver', { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Inbjudan kunde inte accepteras. Försök igen.';
      setSubmissionError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AuthShell compact title="Din inbjudan">
        <p role="status" className="text-sm text-muted-foreground">Hämtar inbjudan…</p>
      </AuthShell>
    );
  }

  if (error) {
    return (
      <AuthShell compact title="Inbjudan kunde inte öppnas" footer={<Link to="/login">Till inloggningen</Link>}>
        <p role="alert" className="auth-error">{error}</p>
        <p className="mt-5 text-sm leading-6 text-muted-foreground">Be ditt åkeri att skicka en ny inbjudningslänk.</p>
      </AuthShell>
    );
  }

  const errorFor = (field: string) => ({ 'aria-invalid': Boolean(formErrors[field]), 'aria-describedby': formErrors[field] ? `join-${field}-error` : undefined });
  const fieldError = (field: string) => formErrors[field] ? <p id={`join-${field}-error`} className="auth-field-error">{formErrors[field]}</p> : null;

  return (
    <AuthShell compact title="Välkommen som förare" description={<>Gå med i <span className="font-medium text-foreground">{invitation?.company_name}</span> och få dina uppdrag i mobilen.</>} footer={<Link to="/login">Till inloggningen</Link>}>
      <p className="auth-note mb-6">Har du redan ett konto? Använd ditt befintliga lösenord. <Link to="/forgot-password">Glömt lösenord?</Link></p>
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {submissionError && <p role="alert" className="auth-error">{submissionError}</p>}
        <div className="auth-field">
          <Label htmlFor="join-name">Ditt namn</Label>
          <Input id="join-name" name="name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} required {...errorFor('name')} className="auth-input" />
          {fieldError('name')}
        </div>
        <div className="auth-field">
          <Label htmlFor="join-email">E-post</Label>
          <Input id="join-email" name="email" type="email" autoComplete="email" value={invitation?.email || ''} readOnly className="auth-input" />
        </div>
        <div className="auth-field">
          <Label htmlFor="join-password">Lösenord</Label>
          <div className="auth-password">
            <Input id="join-password" name="password" autoComplete="new-password" type={showPassword ? 'text' : 'password'} placeholder="Minst 8 tecken" value={password} onChange={e => setPassword(e.target.value)} required {...errorFor('password')} className="auth-input" />
            <button type="button" aria-label={showPassword ? 'Dölj lösenord' : 'Visa lösenord'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button>
          </div>
          {fieldError('password')}
        </div>
        <div className="auth-field">
          <Label htmlFor="join-confirmPassword">Bekräfta lösenord</Label>
          <Input id="join-confirmPassword" name="confirmPassword" autoComplete="new-password" type={showPassword ? 'text' : 'password'} placeholder="Upprepa lösenord" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required {...errorFor('confirmPassword')} className="auth-input" />
          {fieldError('confirmPassword')}
        </div>
        <Button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? 'Skapar konto…' : submissionError ? 'Försök igen' : 'Skapa konto och logga in'}
        </Button>
      </form>
    </AuthShell>
  );
}
