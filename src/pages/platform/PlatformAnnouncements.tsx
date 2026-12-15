import { useInfiniteQuery, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authRequestSignal } from '@/integrations/supabase/auth-request';
import { supabase } from '@/integrations/supabase/client';
import { PlatformLayout } from '@/components/PlatformAdminLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { Plus, Megaphone, Info, AlertTriangle, Sparkles } from 'lucide-react';

const PAGE_SIZE = 25;

interface Announcement {
  id: string;
  title: string;
  message: string;
  type: string;
  active: boolean;
  created_at: string;
  target?: string;
}

export default function PlatformAnnouncements() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState('info');
  const [target, setTarget] = useState('all');
  const [targetCompany, setTargetCompany] = useState('');

  const messages = useInfiniteQuery({
    queryKey: ['platform-announcements', user?.id],
    initialPageParam: 0,
    retry: false,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase
        .from('platform_announcements')
        .select('id, title, message, type, active, created_at, target')
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(pageParam, pageParam + PAGE_SIZE - 1)
        .abortSignal(authRequestSignal(4500));
      if (error) throw error;
      return data;
    },
    getNextPageParam: (lastPage, _pages, offset) => lastPage.length === PAGE_SIZE ? offset + PAGE_SIZE : undefined,
  });
  const announcements: Announcement[] = messages.data?.pages.flat() ?? [];

  // Most announcements go to everyone. Defer the company list until a
  // specific recipient needs to be selected or displayed.
  const recipients = useQuery({
    queryKey: ['platform-companies', 'announcement-recipients', user?.id],
    enabled: (showForm && target === 'company') || announcements.some(a => a.target && !['all', 'active'].includes(a.target)),
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.from('companies').select('id, name').order('name')
        .abortSignal(authRequestSignal(4500));
      if (error) throw error;
      return data;
    },
  });
  const companies = recipients.data;

  const createMutation = useMutation({
    mutationFn: async () => {
      const finalTarget = target === 'company' ? targetCompany : target;
      const { error } = await supabase
        .from('platform_announcements')
        .insert({ title, message, type, created_by: user?.id, target: finalTarget });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-announcements'] });
      setShowForm(false);
      setTitle('');
      setMessage('');
      setType('info');
      setTarget('all');
      setTargetCompany('');
      toast.success('Meddelande skapat');
    },
    onError: () => toast.error('Kunde inte skapa meddelande'),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const { error } = await supabase
        .from('platform_announcements')
        .update({ active })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-announcements'] });
      toast.success('Status uppdaterad');
    },
    onError: () => toast.error('Kunde inte ändra meddelandets status. Försök igen.'),
  });

  const typeIcon = (t: string) => {
    switch (t) {
      case 'warning': return <AlertTriangle className="h-4 w-4 text-amber-500" />;
      case 'update': return <Sparkles className="h-4 w-4 text-violet-500" />;
      default: return <Info className="h-4 w-4 text-blue-500" />;
    }
  };

  const getTargetLabel = (t: string | undefined) => {
    if (!t || t === 'all') return 'Alla';
    if (t === 'active') return 'Aktiva';
    const company = companies?.find((c) => c.id === t);
    return company?.name || 'Specifikt företag';
  };

  return (
    <PlatformLayout title="Systemmeddelanden" description="Meddelanden som visas för kunder">
      <div className="mb-6">
        <Button onClick={() => setShowForm(!showForm)} className="gap-2">
          <Plus className="h-4 w-4" />
          Nytt meddelande
        </Button>
      </div>

      {showForm && (
        <Card className="p-5 mb-6">
          <div className="space-y-4">
            <Input aria-label="Rubrik" placeholder="Rubrik" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Textarea aria-label="Meddelande" placeholder="Meddelande…" value={message} onChange={(e) => setMessage(e.target.value)} rows={3} />
            <div className="flex flex-wrap gap-3">
              <Select value={type} onValueChange={setType}>
                <SelectTrigger aria-label="Typ av meddelande" className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="info">Info</SelectItem>
                  <SelectItem value="warning">Varning</SelectItem>
                  <SelectItem value="update">Uppdatering</SelectItem>
                </SelectContent>
              </Select>
              <Select value={target} onValueChange={(v) => { setTarget(v); if (v !== 'company') setTargetCompany(''); }}>
                <SelectTrigger aria-label="Målgrupp" className="w-48">
                  <SelectValue placeholder="Målgrupp" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alla kunder</SelectItem>
                  <SelectItem value="active">Endast aktiva</SelectItem>
                  <SelectItem value="company">Specifikt företag</SelectItem>
                </SelectContent>
              </Select>
              {target === 'company' && (
                <Select disabled={recipients.isPending || recipients.isError} value={targetCompany} onValueChange={setTargetCompany}>
                  <SelectTrigger aria-label="Företag" className="w-56">
                    <SelectValue placeholder={recipients.isPending ? 'Hämtar företag…' : 'Välj företag…'} />
                  </SelectTrigger>
                  <SelectContent>
                    {companies?.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => createMutation.mutate()}
                disabled={!title.trim() || !message.trim() || (target === 'company' && !companies?.some(c => c.id === targetCompany)) || createMutation.isPending}
              >
                Publicera
              </Button>
              <Button variant="ghost" onClick={() => setShowForm(false)}>Avbryt</Button>
            </div>
          </div>
        </Card>
      )}

      <div className="space-y-3">
        {messages.isPending && <p role="status" className="py-6 text-sm text-muted-foreground">
          {messages.isPaused ? 'Väntar på internetanslutning…' : 'Hämtar systemmeddelanden…'}
        </p>}
        {recipients.isError && <div role="alert" className="space-y-2 rounded-lg border p-4 text-sm">
          <p>Företagsnamnen kunde inte hämtas.</p>
          <Button variant="outline" onClick={() => void recipients.refetch()}>Hämta företag igen</Button>
        </div>}
        {announcements.map((a) => (
          <Card key={a.id} className={`p-5 ${!a.active ? 'opacity-50' : ''}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 basis-64 items-start gap-3 [overflow-wrap:anywhere]">
                {typeIcon(a.type)}
                <div>
                  <h3 className="font-semibold text-sm text-foreground">{a.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">{a.message}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <p className="text-xs text-muted-foreground">
                      {new Date(a.created_at).toLocaleDateString('sv-SE')}
                    </p>
                    <Badge variant="outline" className="text-[10px]">{getTargetLabel(a.target)}</Badge>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Badge variant="outline">{a.type === 'warning' ? 'Varning' : a.type === 'update' ? 'Uppdatering' : 'Info'}</Badge>
                <Switch
                  aria-label={`Visa meddelandet ${a.title}`}
                  disabled={toggleMutation.isPending || messages.isError}
                  checked={a.active}
                  onCheckedChange={(checked) => toggleMutation.mutate({ id: a.id, active: checked })}
                />
              </div>
            </div>
          </Card>
        ))}
        {messages.isError ? (
          <div role="alert" className="space-y-2 rounded-lg border p-4 text-sm">
            <p>{messages.isFetchNextPageError ? 'Kunde inte hämta fler meddelanden.' : 'Systemmeddelandena kunde inte hämtas.'}</p>
            <Button variant="outline" disabled={messages.isFetching} onClick={() => messages.isFetchNextPageError ? void messages.fetchNextPage() : void messages.refetch()}>Försök igen</Button>
          </div>
        ) : messages.hasNextPage && (
          <Button variant="outline" disabled={messages.isFetching} onClick={() => void messages.fetchNextPage()}>
            {messages.isFetchingNextPage ? 'Hämtar fler…' : 'Visa fler meddelanden'}
          </Button>
        )}
        {messages.isSuccess && !announcements.length && (
          <div className="text-center py-12">
            <Megaphone className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Inga systemmeddelanden ännu.</p>
          </div>
        )}
      </div>
    </PlatformLayout>
  );
}
