import { useState, useEffect } from 'react';
import { usePageMeta } from '@/lib/use-page-meta';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
export default function ResetPasswordPage() {
  usePageMeta({ title: 'Återställ lösenord | Aurora Transport', description: '', canonical: 'https://auroratransport.se/reset-password', noindex: true });
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [ready, setReady] = useState(false);
  const [invalidLink, setInvalidLink] = useState(false);
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') { setReady(true); setInvalidLink(false); }
    });
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (!active) return;
      if (session) setReady(true);
      else setInvalidLink(true);
      if (error) setInvalidLink(true);
    }).catch(() => { if (active) setInvalidLink(true); });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || submitting) return;
    setFormError('');
    const validationError = password !== confirm ? 'Lösenorden matchar inte' : password.length < 10 ? 'Lösenordet måste vara minst 10 tecken' : new TextEncoder().encode(password).length > 72 ? 'Lösenordet får innehålla högst 72 byte' : '';
    if (validationError) { setFormError(validationError); toast.error(validationError); return; }
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success('Lösenordet har uppdaterats!');
      navigate('/login', { replace: true });
    } catch { const message = 'Lösenordet kunde inte sparas. Försök igen eller begär en ny länk.'; setFormError(message); toast.error(message); }
    finally { setSubmitting(false); }
  };

  return (
    <AuthShell compact title="Välj ett nytt lösenord" description={ready ? 'Använd minst 10 tecken och ett lösenord du inte använder någon annanstans.' : undefined} footer={<Link to="/login">Tillbaka till inloggning</Link>}>
      {invalidLink && !ready ? <div className="space-y-5"><p className="auth-error" role="alert">Länken har gått ut eller kunde inte verifieras. Begär en ny återställningslänk.</p><Button asChild className="auth-submit"><Link to="/forgot-password">Skicka en ny länk</Link></Button></div> : !ready ? <p role="status" className="py-8 text-sm text-muted-foreground">Verifierar återställningslänk…</p> : <form onSubmit={handleReset} className="space-y-5">
        {formError && <p id="reset-error" role="alert" className="auth-error">{formError}</p>}
        <div className="auth-field"><Label htmlFor="password">Nytt lösenord</Label><div className="auth-password"><Input id="password" name="password" autoComplete="new-password" type={showPassword ? 'text' : 'password'} aria-describedby={formError ? 'reset-error' : undefined} placeholder="Minst 10 tecken" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={10} className="auth-input" /><button type="button" aria-label={showPassword ? 'Dölj lösenord' : 'Visa lösenord'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff /> : <Eye />}</button></div></div>
        <div className="auth-field"><Label htmlFor="confirm">Bekräfta lösenord</Label><Input id="confirm" name="confirmPassword" autoComplete="new-password" type={showPassword ? 'text' : 'password'} aria-describedby={formError ? 'reset-error' : undefined} placeholder="Upprepa lösenordet" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={10} className="auth-input" /></div>
        <Button type="submit" className="auth-submit" disabled={submitting}>{submitting ? 'Uppdaterar…' : 'Spara nytt lösenord'}</Button>
      </form>}
    </AuthShell>
  );
}
