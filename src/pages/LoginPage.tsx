import { useState, useEffect } from 'react';
import { usePageMeta } from '@/lib/use-page-meta';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { getRegistrationDraft } from '@/features/onboarding/registration-service';
import { loginDestination } from '@/lib/login-destination';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { session, role, companyId, isPlatformAdmin, loading, error: profileError, refreshProfile } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  usePageMeta({
    title: 'Logga in | Aurora Transport',
    description: 'Logga in på Aurora Transport för att hantera uppdrag, förare och fakturor.',
    canonical: 'https://auroratransport.se/login',
    noindex: true,
  });

  useEffect(() => {
    if (!loading && session && !profileError) {
      if (!companyId && getRegistrationDraft(session.user.user_metadata)) { navigate('/register', { replace: true }); return; }
      navigate(loginDestination(location.state?.from, { role, isPlatformAdmin }), { replace: true });
    }
  }, [loading, session, role, companyId, isPlatformAdmin, profileError, navigate, location.state]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setLoginError('');
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      toast.success('Välkommen!');
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      const msg = message.includes('Invalid login credentials') ? 'Fel e-post eller lösenord. Försök igen.' : message.includes('Email not confirmed') ? 'Bekräfta din e-post via länken i välkomstmejlet innan du loggar in.' : 'Inloggningen misslyckades. Kontrollera din anslutning och försök igen.';
      setLoginError(msg);
      toast.error(msg);
    } finally { setSubmitting(false); }
  };

  return (
    <AuthShell title="Välkommen tillbaka" description="Logga in för att fortsätta arbetsdagen." footer={<>Ny hos Aurora? <Link to="/register">Starta en gratis provperiod</Link></>}>
      {profileError && <div role="alert" className="auth-error mb-5">{profileError}<Button variant="ghost" size="sm" onClick={() => void refreshProfile().catch(() => {})}>Försök igen</Button></div>}
      <form onSubmit={handleLogin} className="space-y-5">
        {loginError && <p id="login-error" role="alert" className="auth-error">{loginError}</p>}
        <div className="auth-field">
          <Label htmlFor="email">E-post</Label>
          <Input id="email" type="email" name="email" autoComplete="username" autoCapitalize="none" spellCheck={false} inputMode="email" placeholder="namn@foretag.se" value={email} onChange={(e) => setEmail(e.target.value)} required aria-describedby={loginError ? 'login-error' : undefined} className="auth-input" />
        </div>
        <div className="auth-field">
          <div className="flex items-center justify-between gap-3"><Label htmlFor="password">Lösenord</Label><Link to="/forgot-password" className="auth-link text-xs">Glömt lösenord?</Link></div>
          <div className="auth-password">
            <Input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Ditt lösenord" value={password} onChange={(e) => setPassword(e.target.value)} required aria-describedby={loginError ? 'login-error' : undefined} className="auth-input" />
            <button type="button" aria-label={showPassword ? 'Dölj lösenord' : 'Visa lösenord'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff /> : <Eye />}</button>
          </div>
        </div>
        <Button type="submit" disabled={submitting} className="auth-submit">{submitting ? 'Loggar in…' : 'Logga in'}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Button>
      </form>
      <p className="mt-7 text-center text-sm text-[#666]">Vill du se hur det fungerar?<br /><Link className="auth-link mt-2 inline-flex min-h-11 items-center" to="/boka-demo">Boka en genomgång</Link><span aria-hidden="true"> · </span><Link className="auth-link mt-2 inline-flex min-h-11 items-center" to="/demo">Testa med exempeluppdrag</Link></p>
    </AuthShell>
  );
}
