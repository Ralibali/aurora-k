import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function CompanyStep({ name, orgNumber, email, submitting, onNameChange, onOrgNumberChange, onSubmit }: {
  name: string;
  orgNumber: string;
  email: string;
  submitting: boolean;
  onNameChange: (value: string) => void;
  onOrgNumberChange: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <div className="space-y-5">
      <div><h2 className="text-lg font-semibold">Välkommen till Aurora Transport</h2><p className="mt-1 text-sm text-muted-foreground">Bekräfta företagsuppgifterna innan ni börjar arbeta.</p></div>
      <div className="space-y-2"><Label htmlFor="onboarding-company-name">Företagsnamn</Label><Input className="auth-input" id="onboarding-company-name" name="organization" autoComplete="organization" value={name} onChange={event => onNameChange(event.target.value)} /></div>
      <div className="space-y-2"><Label htmlFor="onboarding-org-number">Organisationsnummer</Label><Input className="auth-input" id="onboarding-org-number" inputMode="numeric" value={orgNumber} onChange={event => onOrgNumberChange(event.target.value)} placeholder="556000-0000" /></div>
      <div className="space-y-2"><Label htmlFor="onboarding-email">Administratörens e-post</Label><Input className="auth-input" id="onboarding-email" type="email" value={email} readOnly /></div>
      <Button className="auth-submit" disabled={submitting || !name.trim()} onClick={onSubmit}>{submitting ? 'Sparar…' : 'Spara och fortsätt'}<ArrowRight className="ml-2 h-4 w-4" /></Button>
    </div>
  );
}
