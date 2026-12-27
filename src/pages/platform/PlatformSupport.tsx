import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { PlatformLayout } from '@/components/PlatformAdminLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useState } from 'react';
import { toast } from 'sonner';
import { MessageSquare, Clock, CheckCircle, AlertCircle, Headphones } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

type StatusFilter = 'all' | 'open' | 'answered' | 'closed';

const priorityLabels: Record<string, string> = { low: 'Låg', normal: 'Normal', high: 'Hög', urgent: 'Brådskande' };

interface Ticket {
  id: string;
  company_id: string;
  created_by: string;
  subject: string;
  message: string;
  status: string;
  priority: string;
  admin_reply: string | null;
  replied_at: string | null;
  created_at: string;
}

export default function PlatformSupport() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('open');

  const { data: tickets } = useQuery({
    queryKey: ['platform-support-tickets'],
    queryFn: async () => {
      const { data } = await (supabase
        .from('support_tickets')
        .select('*')
        .order('created_at', { ascending: false }));
      return (data || []) as Ticket[];
    },
  });

  const { data: companies } = useQuery({
    queryKey: ['platform-companies'],
    queryFn: async () => {
      const { data } = await supabase.from('companies').select('id, name');
      return data || [];
    },
  });

  const replyMutation = useMutation({
    mutationFn: async ({ ticketId, reply }: { ticketId: string; reply: string }) => {
      const { error } = await supabase
        .from('support_tickets')
        .update({
          admin_reply: reply,
          replied_at: new Date().toISOString(),
          replied_by: user?.id,
          status: 'answered',
        })
        .eq('id', ticketId).select('id').single();
      if (error) throw error;

      // The server resolves the recipient and saved reply from this ticket.
      try {
        const { error: mailError } = await supabase.functions.invoke('send-email', {
          body: { templateName: 'support-reply', templateData: { ticketId } },
        });
        return { mailSent: !mailError };
      } catch { return { mailSent: false }; }
    },
    onSuccess: ({ mailSent }) => {
      queryClient.invalidateQueries({ queryKey: ['platform-support-tickets'] });
      setReplyingTo(null);
      setReplyText('');
      if (mailSent) toast.success('Svar sparat och mejl skickat');
      else toast.warning('Svaret är sparat, men mejlet kunde inte skickas.');
    },
    onError: () => toast.error('Kunde inte skicka svar'),
  });

  const closeMutation = useMutation({
    mutationFn: async (ticketId: string) => {
      const { error } = await supabase
        .from('support_tickets')
        .update({ status: 'closed' })
        .eq('id', ticketId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-support-tickets'] });
      toast.success('Ärende stängt');
    },
  });

  const getCompanyName = (companyId: string) =>
    companies?.find((c) => c.id === companyId)?.name || 'Okänt företag';

  const statusIcon = (status: string) => {
    switch (status) {
      case 'open': return <AlertCircle className="h-4 w-4 text-warning" />;
      case 'answered': return <MessageSquare className="h-4 w-4 text-info" />;
      case 'closed': return <CheckCircle className="h-4 w-4 text-success" />;
      default: return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const filteredTickets = tickets?.filter((t) => statusFilter === 'all' || t.status === statusFilter) || [];
  const openCount = tickets?.filter((t) => t.status === 'open').length || 0;

  const filterTabs: { label: string; value: StatusFilter }[] = [
    { label: 'Alla', value: 'all' },
    { label: 'Öppna', value: 'open' },
    { label: 'Besvarade', value: 'answered' },
    { label: 'Stängda', value: 'closed' },
  ];

  return (
    <PlatformLayout title="Supportärenden" description={`${openCount} öppna ärenden`}>
      <div className="flex flex-wrap gap-1 mb-6">
        {filterTabs.map((tab) => (
          <Button
            key={tab.value}
            variant={statusFilter === tab.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => setStatusFilter(tab.value)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <div className="space-y-4">
        {filteredTickets.map((ticket) => (
          <Card key={ticket.id} className="p-5">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-start gap-3">
                {statusIcon(ticket.status)}
                <div>
                  <h3 className="font-semibold text-foreground text-sm">{ticket.subject}</h3>
                  <p className="text-xs text-muted-foreground">
                    {getCompanyName(ticket.company_id)} · {new Date(ticket.created_at).toLocaleDateString('sv-SE')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={['high', 'urgent'].includes(ticket.priority) ? 'destructive' : 'outline'}>
                  {priorityLabels[ticket.priority] ?? ticket.priority}
                </Badge>
                <Badge variant={ticket.status === 'open' ? 'warning' : ticket.status === 'answered' ? 'info' : 'secondary'}>
                  {ticket.status === 'open' ? 'Öppen' : ticket.status === 'answered' ? 'Besvarad' : 'Stängd'}
                </Badge>
              </div>
            </div>

            <p className="text-sm text-muted-foreground mb-3 whitespace-pre-wrap">{ticket.message}</p>

            {ticket.admin_reply && (
              <div className="bg-info/10 rounded-lg p-3 mb-3 border border-info/20">
                <p className="text-xs font-medium text-info mb-1">Svar från Aurora Media:</p>
                <p className="text-sm text-foreground whitespace-pre-wrap">{ticket.admin_reply}</p>
              </div>
            )}

            {replyingTo === ticket.id ? (
              <div className="space-y-2">
                <Textarea placeholder="Skriv ditt svar..." value={replyText} onChange={(e) => setReplyText(e.target.value)} rows={3} />
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => replyMutation.mutate({ ticketId: ticket.id, reply: replyText })} disabled={!replyText.trim() || replyMutation.isPending}>
                    Skicka svar
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { setReplyingTo(null); setReplyText(''); }}>Avbryt</Button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2">
                {ticket.status !== 'closed' && (
                  <>
                    <Button size="sm" variant="outline" onClick={() => setReplyingTo(ticket.id)}>Svara</Button>
                    <Button size="sm" variant="ghost" onClick={() => closeMutation.mutate(ticket.id)}>Stäng</Button>
                  </>
                )}
              </div>
            )}
          </Card>
        ))}
        {filteredTickets.length === 0 && (
          <div className="text-center py-12">
            <Headphones className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Inga supportärenden matchar filtret.</p>
          </div>
        )}
      </div>
    </PlatformLayout>
  );
}
