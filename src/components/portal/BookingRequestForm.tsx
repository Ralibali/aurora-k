import { SwedishDateInput } from '@/components/ui/swedish-date-input';
import { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Send, Loader2, CheckCircle2, Inbox } from 'lucide-react';
import { toast } from 'sonner';
import { fetchSupabaseFunction } from '@/lib/supabase-url';

export type PortalBookingItem = {
  id: string;
  title?: string;
  preferred_date?: string | null;
  status?: string;
};

interface BookingRequestFormProps {
  token: string;
  bookings: PortalBookingItem[];
  onCreated: (booking: PortalBookingItem) => void;
}

const statusVariants: Record<string, BadgeProps['variant']> = { accepted: 'success', rejected: 'destructive', needs_info: 'info' };
const statusLabels: Record<string, string> = {
  pending: 'Ny',
  accepted: 'Accepterad',
  rejected: 'Avvisad',
  needs_info: 'Behöver komplettering',
};

export function BookingRequestForm({ token, bookings, onCreated }: BookingRequestFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const controllerRef = useRef<AbortController | null>(null);
  useEffect(() => () => controllerRef.current?.abort(), [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !title.trim()) return;

    setSubmitting(true);
    setError('');
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const { booking } = await fetchSupabaseFunction<{ booking: PortalBookingItem }>('customer-portal', { token }, {
        method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim(), description: description.trim() || undefined, preferred_date: preferredDate || undefined }),
      });
      if (controller.signal.aborted) return;
      if (!booking?.id) throw new Error('Servern bekräftade inte förfrågan. Uppdatera portalen innan du försöker igen.');
      onCreated(booking);
      setTitle('');
      setDescription('');
      setPreferredDate('');
      setSubmitted(true);
      toast.success('Förfrågan skickad!');

    } catch (err) {
      if (!controller.signal.aborted) {
        const message = err instanceof Error ? err.message : 'Kunde inte skicka förfrågan.';
        setError(message);
        toast.error(message);
      }
    } finally {
      if (!controller.signal.aborted) setSubmitting(false);
    }
  };

  return (
    <div className="portal-booking space-y-4">
      <Card className="portal-surface">
        <CardHeader>
          <CardTitle className="text-base">Ny förfrågan</CardTitle>
        </CardHeader>
        <CardContent>
          {submitted ? (
            <div className="text-center py-6" role="status">
              <CheckCircle2 className="h-10 w-10 mx-auto mb-3 text-primary" />
              <p className="font-medium">Tack! Din förfrågan har skickats.</p>
              <p className="text-sm text-muted-foreground mt-1">Vi återkommer så snart som möjligt.</p><Button className="mt-4" variant="outline" onClick={() => setSubmitted(false)}>Skicka en ny förfrågan</Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <p role="alert" className="portal-form-error">{error}</p>}
              <div className="space-y-2">
                <Label htmlFor="booking-title">Titel *</Label>
                <Input
                  id="booking-title"
                  placeholder="T.ex. Transport Göteborg–Stockholm"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={255}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="booking-desc">Beskrivning</Label>
                <Textarea
                  id="booking-desc"
                  placeholder="Beskriv vad ni behöver hjälp med..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={2000}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="booking-date">Önskat datum</Label>
                <SwedishDateInput
                  id="booking-date"
                  type="date"
                  value={preferredDate}
                  onValueChange={setPreferredDate}
                />
              </div>
              <Button type="submit" disabled={submitting || !title.trim()} className="portal-primary w-full gap-2 sm:w-auto">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {submitting ? 'Skickar…' : 'Skicka förfrågan'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card className="portal-surface">
        <CardHeader>
          <CardTitle className="text-base">Tidigare förfrågningar</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {bookings.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Inbox className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Inga tidigare förfrågningar</p>
            </div>
          ) : (<>
            <div className="portal-booking-mobile"><ul>{bookings.map(booking => <li key={booking.id}><div className="portal-card-top"><h3>{booking.title || 'Transportförfrågan'}</h3><Badge variant={statusVariants[booking.status] ?? 'warning'}>{statusLabels[booking.status] || booking.status || 'Ny'}</Badge></div><p className="mt-2 text-sm text-muted-foreground">Önskat datum: {booking.preferred_date || 'Ej angivet'}</p></li>)}</ul></div>
            <div className="portal-booking-desktop"><Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Titel</TableHead>
                  <TableHead>Önskat datum</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bookings.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium">{b.title}</TableCell>
                    <TableCell>{b.preferred_date || '—'}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariants[b.status] ?? 'warning'}>
                        {statusLabels[b.status] || b.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table></div>
          </>)}
        </CardContent>
      </Card>
    </div>
  );
}
