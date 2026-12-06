import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { DriverInvite } from '@/features/onboarding/onboarding-service';

export function InviteStep({ invites, submitting, onChange, onAdd, onRemove, onSubmit, onSkip }: {
  invites: DriverInvite[];
  submitting: boolean;
  onChange: (index: number, field: keyof DriverInvite, value: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onSubmit: () => void;
  onSkip: () => void;
}) {
  return (
    <div className="space-y-5">
      <div><h2 className="text-lg font-semibold">Bjud in chaufförer</h2><p className="mt-1 text-sm text-muted-foreground">Chaufförerna får en länk för att skapa sina konton. Du kan också bjuda in dem senare.</p></div>
      <div className="space-y-3">{invites.map((invite, index) => <fieldset key={index} className="rounded-lg border p-4" disabled={submitting}><legend className="px-1 text-xs font-medium text-muted-foreground">Chaufför {index + 1}</legend><div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><div className="space-y-1.5"><Label htmlFor={`invite-name-${index}`}>Namn</Label><Input className="auth-input" id={`invite-name-${index}`} autoComplete="off" placeholder="För- och efternamn" value={invite.name} onChange={event => onChange(index, 'name', event.target.value)} /></div><div className="space-y-1.5"><Label htmlFor={`invite-email-${index}`}>E-post</Label><Input className="auth-input" id={`invite-email-${index}`} type="email" autoComplete="off" autoCapitalize="none" inputMode="email" spellCheck={false} placeholder="namn@foretag.se" value={invite.email} onChange={event => onChange(index, 'email', event.target.value)} /></div><Button type="button" variant="ghost" size="icon" className="justify-self-end" disabled={invites.length === 1} onClick={() => onRemove(index)} aria-label={`Ta bort inbjudan ${index + 1}`}><Trash2 className="h-4 w-4" /></Button></div></fieldset>)}</div>
      <Button type="button" variant="outline" size="sm" disabled={submitting} onClick={onAdd}><Plus className="mr-1 h-4 w-4" /> Lägg till chaufför</Button>
      <div className="space-y-2"><Button className="auth-submit" disabled={submitting} onClick={onSubmit}>{submitting ? 'Skickar…' : 'Skicka inbjudningar'}</Button><Button type="button" variant="ghost" className="w-full" disabled={submitting} onClick={onSkip}>Hoppa över</Button></div>
    </div>
  );
}
