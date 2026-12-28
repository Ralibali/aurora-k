import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { PUBLIC_SITE_URL } from '@/lib/constants';

type OfficeUser = { user_id: string; full_name: string; email: string; removable: boolean };
type Invite = { id: string; email: string; name: string | null; token: string; expires_at: string | null };
type Result<T> = Promise<{ data: T | null; error: { message: string; code?: string } | null }>;
type InviteQuery = Result<Invite[]> & { eq(column: string, value: string): InviteQuery; is(column: string, value: null): InviteQuery };
// Lovable generates the shared types after the migration. Keep the new parts local until then.
const client = supabase as unknown as {
  rpc(name: 'list_office_users'): Result<OfficeUser[]>;
  rpc(name: 'invite_office_user', args: { p_email: string; p_name: string }): Result<string>;
  rpc(name: 'remove_office_user', args: { p_user_id: string }): Result<null>;
  from(name: 'invitations'): { select(columns: string): InviteQuery; delete(): { eq(column: string, value: string): Result<null> } };
};

function check(error: { message: string; code?: string } | null) {
  if (error) throw new Error(error.code ? error.message : 'Ingen kontakt med servern. Försök igen.');
}
const message = (cause: unknown) => cause instanceof Error ? cause.message : 'Något gick fel. Försök igen.';
const errorBox = 'rounded-xl border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive';

async function sendInvite(email: string, token: string) {
  const { error } = await supabase.functions.invoke('send-email', {
    body: { to: email, templateName: 'driver-invite', templateData: { joinUrl: `${PUBLIC_SITE_URL}/join?token=${token}` } },
  });
  return !error;
}

export function OfficeUsers() {
  const { user, companyId } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState<OfficeUser | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ['office-users'] });

  const list = useQuery({
    queryKey: ['office-users', companyId], enabled: !!companyId,
    queryFn: async () => {
      const [users, invites] = await Promise.all([
        client.rpc('list_office_users'),
        client.from('invitations').select('id, email, name, token, expires_at').eq('company_id', companyId!).eq('role', 'admin').is('accepted_at', null),
      ]);
      check(users.error); check(invites.error);
      return { users: users.data ?? [], invites: invites.data ?? [] };
    },
  });

  const invite = useMutation({
    mutationFn: async (person: { name: string; email: string }) => {
      const { data, error: failure } = await client.rpc('invite_office_user', { p_email: person.email.trim(), p_name: person.name.trim() });
      check(failure);
      if (!data) throw new Error('Inbjudan kunde inte skapas. Försök igen.');
      return sendInvite(person.email.trim(), data);
    },
    onSuccess: (sent, person) => {
      if (sent) toast.success(`Inbjudan är skickad till ${person.email.trim()}.`);
      else toast.warning('Inbjudan är sparad, men mejlet gick inte iväg. Kopiera länken i listan.');
      setOpen(false); setName(''); setEmail(''); setError('');
      void refresh();
    },
    onError: cause => setError(message(cause)),
  });
  const cancel = useMutation({
    mutationFn: async (id: string) => check((await client.from('invitations').delete().eq('id', id)).error),
    onSuccess: () => { toast.success('Inbjudan är borttagen. Länken fungerar inte längre.'); void refresh(); },
    onError: cause => toast.error(message(cause)),
  });
  const remove = useMutation({
    mutationFn: async (person: OfficeUser) => check((await client.rpc('remove_office_user', { p_user_id: person.user_id })).error),
    onSuccess: (_data, person) => { toast.success(`${person.full_name} kommer inte längre åt företaget.`); setRemoving(null); void refresh(); },
    onError: cause => toast.error(message(cause)),
  });
  const copy = async (token: string) => {
    try { await navigator.clipboard.writeText(`${PUBLIC_SITE_URL}/join?token=${token}`); toast.success('Länken är kopierad.'); }
    catch { toast.error('Länken kunde inte kopieras.'); }
  };

  return (
    <section aria-label="Kontorets inloggningar" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-xl"><h3 className="font-semibold">Kontoret</h3><p className="mt-1 text-sm text-muted-foreground">Alla här har samma behörighet: uppdrag, kunder, löneunderlag, fakturor och inställningar.</p></div>
        <Button onClick={() => { setOpen(true); setError(''); }}>Bjud in till kontoret</Button>
      </div>
      {list.isLoading ? <p role="status" className="text-sm text-muted-foreground">Hämtar inloggningarna…</p>
        : list.isError ? <div role="alert" className="space-y-3 text-sm"><p>Inloggningarna kunde inte hämtas.</p><Button variant="outline" onClick={() => void list.refetch()}>Försök igen</Button></div>
        : <ul className="divide-y rounded-2xl border">
          {list.data?.users.map(person => <li key={person.user_id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0"><p className="break-words font-medium">{person.full_name}{person.user_id === user?.id && ' (du)'}</p><p className="break-all text-sm text-muted-foreground">{person.email}</p></div>
            {person.removable && <Button variant="outline" onClick={() => setRemoving(person)} aria-label={`Ta bort ${person.full_name}`}>Ta bort</Button>}
          </li>)}
          {list.data?.invites.map(row => {
            const expired = !!row.expires_at && Date.parse(row.expires_at) <= Date.now();
            return <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0"><p className="break-words font-medium">{row.name}</p><p className="break-all text-sm text-muted-foreground">{row.email}</p><p className="text-sm text-warning">{expired ? 'Länken har gått ut. Bjud in igen.' : 'Har inte svarat än'}</p></div>
              <div className="flex flex-wrap gap-2">
                {!expired && <Button variant="outline" onClick={() => void copy(row.token)}>Kopiera länk</Button>}
                <Button variant="ghost" disabled={cancel.isPending} onClick={() => cancel.mutate(row.id)} aria-label={`Ta bort inbjudan till ${row.email}`}>Ta bort</Button>
              </div>
            </li>;
          })}
        </ul>}

      <Dialog open={open} onOpenChange={value => { if (!invite.isPending) setOpen(value); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Bjud in till kontoret</DialogTitle><DialogDescription>Personen får ett mejl och väljer sitt eget lösenord. Hen ser och kan ändra allt som du kan, även löner och fakturor.</DialogDescription></DialogHeader>
          <form className="space-y-4" noValidate onSubmit={event => { event.preventDefault(); if (!invite.isPending) { setError(''); invite.mutate({ name, email }); } }}>
            <div className="space-y-2"><Label htmlFor="office-name">Namn</Label><Input id="office-name" autoComplete="off" maxLength={100} value={name} onChange={e => setName(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="office-email">E-post</Label><Input id="office-email" type="email" autoComplete="off" maxLength={254} value={email} onChange={e => setEmail(e.target.value)} /></div>
            {error && <p role="alert" className={errorBox}>{error}</p>}
            <Button type="submit" className="h-12 w-full" disabled={invite.isPending}>{invite.isPending ? 'Skickar…' : 'Skicka inbjudan'}</Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={!!removing} onOpenChange={value => { if (!value && !remove.isPending) setRemoving(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Ta bort {removing?.full_name}?</DialogTitle><DialogDescription>Personen tappar åtkomsten direkt. Det hen har gjort finns kvar.</DialogDescription></DialogHeader>
          <div className="flex flex-wrap gap-2"><Button variant="destructive" disabled={remove.isPending} onClick={() => removing && remove.mutate(removing)}>{remove.isPending ? 'Tar bort…' : 'Ta bort'}</Button><Button variant="outline" disabled={remove.isPending} onClick={() => setRemoving(null)}>Behåll</Button></div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
