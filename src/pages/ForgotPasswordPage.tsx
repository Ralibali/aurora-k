import { useState } from 'react';
import { usePageMeta } from '@/lib/use-page-meta';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';
import { toast } from 'sonner';
import { requestAuthEmail } from '@/lib/auth-email';
export default function ForgotPasswordPage() {
  usePageMeta({ title: 'Glömt lösenord | Aurora Transport', description: '', canonical: 'https://auroratransport.se/forgot-password', noindex: true });
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');
    setSubmitting(true);
    try {
      await requestAuthEmail({ type: 'recovery', email });
      setSent(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Mejlet kunde inte begäras.';
      setFormError(message);
      toast.error(message);
    } finally { setSubmitting(false); }
  };

  return (
    <AuthShell compact title={sent ? 'Kolla din inkorg' : 'Glömt lösenord?'} description={sent ? undefined : 'Ange din e-post så skickar vi en länk för att välja ett nytt lösenord.'} footer={<Link to="/login" className="inline-flex min-h-11 items-center gap-2"><ArrowLeft size={15} />Tillbaka till inloggning</Link>}>
      {sent ? <div className="space-y-5" role="status">
        <CheckCircle2 className="auth-success-icon" aria-hidden="true" />
        <p className="text-sm leading-7 text-muted-foreground">Om kontot finns skickas ett e-postmeddelande till <strong className="break-all text-foreground">{email}</strong> med en länk för att återställa lösenordet.</p>
        <p className="text-xs leading-6 text-muted-foreground">Hittar du inte mejlet? Titta i skräpposten och kontrollera att adressen stämmer.</p>
        <Button variant="outline" className="w-full" onClick={() => setSent(false)}>Ange en annan e-post</Button>
      </div> : <form onSubmit={handleSubmit} className="space-y-5">
        {formError && <p role="alert" className="auth-error">{formError}</p>}
        <div className="auth-field"><Label htmlFor="email">E-post</Label><Input id="email" type="email" name="email" autoComplete="email" autoCapitalize="none" spellCheck={false} inputMode="email" placeholder="namn@foretag.se" value={email} onChange={(e) => setEmail(e.target.value)} required className="auth-input" /></div>
        <Button type="submit" className="auth-submit" disabled={submitting}>{submitting ? 'Skickar…' : 'Skicka återställningslänk'}</Button>
      </form>}
    </AuthShell>
  );
}
