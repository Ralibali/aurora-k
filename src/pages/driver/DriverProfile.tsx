import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useData';
import { User, Lock, Mail, Eye, EyeOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useEffectiveDriverSettings } from '@/hooks/useDriverSettings';

export default function DriverProfile() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, signOut } = useAuth();
  const { data: profile, isLoading, isError, refetch } = useProfile(user?.id);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPw, setChangingPw] = useState(false);
  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [availabilityError, setAvailabilityError] = useState('');
  const [logoutError, setLogoutError] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const { data: driverSettings } = useEffectiveDriverSettings(user?.id);
  const showAvailability = driverSettings?.show_availability_toggle ?? true;

  const isAvailable = profile ? profile.is_available ?? true : false;
  const availabilityText = isLoading ? 'Hämtar status…' : !profile ? 'Status kan inte visas just nu' : isAvailable ? 'Ledig för uppdrag' : 'Inte tillgänglig';

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setLogoutError('');
    try { await signOut(); navigate('/'); }
    catch { setLogoutError('Du kunde inte loggas ut. Försök igen.'); }
    finally { setSigningOut(false); }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (changingPw) return;
    setPasswordError('');
    const validationError = newPassword.length < 6 ? 'Lösenordet måste vara minst 6 tecken' : newPassword !== confirmPassword ? 'Lösenorden matchar inte' : '';
    if (validationError) { setPasswordError(validationError); return; }
    setChangingPw(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      toast.success('Lösenordet har ändrats!');
      setNewPassword(''); setConfirmPassword('');
    } catch { setPasswordError('Lösenordet kunde inte sparas. Dina uppgifter finns kvar så att du kan försöka igen.'); }
    finally { setChangingPw(false); }
  };

  const handleToggleAvailability = async () => {
    if (!user?.id || !profile || togglingAvailability) return;
    const nextAvailable = !isAvailable;
    setAvailabilityError('');
    setTogglingAvailability(true);
    try {
      const { error } = await supabase.from('profiles').update({ is_available: nextAvailable }).eq('id', user.id);
      if (error) throw error;
      if (profile) queryClient.setQueryData(['profiles', user.id], { ...profile, is_available: nextAvailable });
      void queryClient.invalidateQueries({ queryKey: ['profiles', user.id] });
      toast.success(nextAvailable ? 'Du är nu tillgänglig' : 'Du är nu otillgänglig');
    } catch { setAvailabilityError('Din status kunde inte sparas. Försök igen.'); }
    finally { setTogglingAvailability(false); }
  };

  return (
      <div className="driver-page space-y-5">
        <header className="driver-page-heading"><h1>Min profil</h1><p>Dina uppgifter, tillgänglighet och lösenord.</p></header>
        {isError && <div role="alert" className="driver-form-error"><p>Profilen kunde inte hämtas.</p><Button variant="outline" className="mt-3" onClick={() => void refetch()}>Försök igen</Button></div>}
        <Card>
          <CardContent className="driver-profile-identity">
            <div className="driver-profile-avatar"><User aria-hidden="true" /></div>
            {isLoading ? (
              <Skeleton className="h-6 w-32" />
            ) : (
              <div className="min-w-0 space-y-1">
                <h2 className="break-words text-lg font-medium">{profile?.full_name || user?.email}</h2>
                <div className="flex items-start gap-1.5 text-sm text-muted-foreground">
                  <Mail className="mt-1 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="break-all">{profile?.email || user?.email}</span>
                </div>
                <p className="text-xs text-muted-foreground">Förare</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Availability toggle */}
        {showAvailability && (
          <Card>
            <CardContent className="py-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p id="driver-availability-label" className="text-sm font-medium">Tillgänglighetsstatus</p>
                  <p id="driver-availability-value" className="mt-1 text-xs text-muted-foreground">{availabilityText}</p>
                </div>
                <button type="button" role="switch" aria-checked={isAvailable} aria-labelledby="driver-availability-label" aria-describedby="driver-availability-value" className="driver-availability-toggle" onClick={() => void handleToggleAvailability()} disabled={togglingAvailability || isLoading || isError || !profile}>
                  <span className="driver-availability-track" data-checked={isAvailable}><span /></span>
                </button>
              </div>
              {availabilityError && <p role="alert" className="driver-form-error mt-3">{availabilityError}</p>}
            </CardContent>
          </Card>
        )}

        {/* Change password */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Lock className="h-4 w-4 text-muted-foreground" /> Byt lösenord
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-3">
              {passwordError && <p id="driver-password-error" role="alert" className="driver-form-error">{passwordError}</p>}
              <div className="space-y-1.5">
                <Label htmlFor="new-pw">Nytt lösenord</Label>
                <div className="driver-password-field"><Input id="new-pw" name="newPassword" autoComplete="new-password" type={showPassword ? 'text' : 'password'} value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Minst 6 tecken" aria-describedby={passwordError ? 'driver-password-error' : undefined} required /><button type="button" aria-label={showPassword ? 'Dölj lösenord' : 'Visa lösenord'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button></div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm-pw">Bekräfta lösenord</Label>
                <Input id="confirm-pw" name="confirmPassword" autoComplete="new-password" type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Upprepa lösenordet" aria-describedby={passwordError ? 'driver-password-error' : undefined} required />
              </div>
              <Button type="submit" className="driver-primary w-full" disabled={changingPw}>
                {changingPw ? 'Sparar…' : 'Spara nytt lösenord'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {logoutError && <p role="alert" className="driver-form-error">{logoutError}</p>}
        <Button variant="outline" className="w-full text-destructive hover:text-destructive hover:bg-destructive/5" disabled={signingOut} onClick={() => void handleLogout()}>
          {signingOut ? 'Loggar ut…' : 'Logga ut'}
        </Button>
      </div>
  );
}
