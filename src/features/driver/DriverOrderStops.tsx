import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigation } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatStockholmTime, getStockholmDateKey } from '@/features/dispatch/dispatch-utils';
import { googleDirectionsUrl } from '@/features/routes/google-route';
import { supabase } from '@/integrations/supabase/client';
import { canCompleteDriverAssignment } from './assignment-flow';

type Order = {
  id: string;
  address: string;
  pickup_address?: string | null;
  delivery_address?: string | null;
  scheduled_start: string;
  scheduled_end?: string | null;
  actual_start?: string | null;
  status: string;
};

const client = supabase as unknown as {
  rpc(name: 'confirm_driver_pickup', params: { p_assignment_id: string; p_pickup_address: string }): PromiseLike<{ error: { message: string } | null }>;
};

function directions(address: string) {
  if (typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent)) {
    return `https://maps.apple.com/?daddr=${encodeURIComponent(address)}&dirflg=d`;
  }
  return googleDirectionsUrl({ address });
}

export function DriverOrderStops({ order }: { order: Order }) {
  const pickup = order.pickup_address?.trim();
  const delivery = order.delivery_address?.trim();
  const twoStops = Boolean(pickup && delivery);
  const closed = ['cancelled', 'completed'].includes(order.status);
  const queryClient = useQueryClient();
  const queryKey = ['driver-pickup', order.id, pickup];
  const confirmation = useQuery({
    queryKey,
    enabled: twoStops,
    queryFn: async () => {
      const { data, error } = await supabase.from('assignment_logs').select('id')
        .eq('assignment_id', order.id).eq('action', 'Hämtning bekräftad').eq('new_value', pickup!).limit(1);
      if (error) throw new Error(error.message);
      return Boolean(data?.length);
    },
  });
  const confirm = useMutation({
    networkMode: 'always',
    mutationFn: async (stop: { id: string; address: string }) => {
      const { error } = await client.rpc('confirm_driver_pickup', { p_assignment_id: stop.id, p_pickup_address: stop.address });
      if (error) throw new Error(error.message);
    },
    onSuccess: (_, stop) => {
      queryClient.setQueryData(['driver-pickup', stop.id, stop.address], true);
      void queryClient.invalidateQueries({ queryKey: ['assignment_logs', stop.id] });
    },
  });
  const stops = [
    { label: 'Hämtning', address: pickup, time: order.scheduled_start, timeLabel: 'Planerad start' },
    { label: 'Lämning', address: delivery, time: order.scheduled_end, timeLabel: 'Planerat slut' },
  ].filter(stop => stop.address);
  if (!stops.length) stops.push({ label: 'Uppdragsadress', address: order.address?.trim(), time: order.scheduled_start, timeLabel: 'Planerad start' });
  const known = !twoStops || confirmation.data !== undefined;
  const nextIndex = confirmation.data ? 1 : 0;
  return (
    <section aria-label="Stopp på körordern" className="space-y-3">
      {stops.map(({ label, address, time, timeLabel }, index) => {
        const next = !closed && known && index === nextIndex;
        return (
          <div key={label} className={next ? 'rounded-xl border border-primary/35 p-3' : 'rounded-xl border p-3'}>
            <h2 className="text-sm font-semibold">{next ? 'Nästa stopp · ' : ''}{label}</h2>
            <p className="mt-1 break-words">{address || 'Adress saknas'}</p>
            {time && <p className="mt-1 text-xs text-muted-foreground">{timeLabel} <time dateTime={time}>{getStockholmDateKey(time)} kl. {formatStockholmTime(time)}</time></p>}
            {confirmation.data && index === 0 && <p role="status" className="mt-1 text-sm font-medium text-primary">Hämtning bekräftad</p>}
            {address && <a className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary underline" href={directions(address)} target="_blank" rel="noopener noreferrer" aria-label={`Öppna vägbeskrivning till ${address}`}><Navigation aria-hidden="true" className="h-4 w-4" />Öppna vägbeskrivning</a>}
            {next && pickup && delivery && index === 0 && canCompleteDriverAssignment(order) && (
              <Button type="button" className="min-h-11 w-full" disabled={confirm.isPending} onClick={() => confirm.mutate({ id: order.id, address: pickup })}>
                {confirm.isPending ? 'Väntar på bekräftelse…' : 'Bekräfta hämtning'}
              </Button>
            )}
          </div>
        );
      })}
      {twoStops && !closed && confirmation.isError && <p className="text-sm" role="status">Kunde inte hämta hämtningsstatus. <button type="button" className="inline-flex min-h-11 items-center underline" onClick={() => void confirmation.refetch()}>Försök igen</button></p>}
      {confirm.isError && !confirmation.data && <p className="text-sm text-destructive" role="alert">Kunde inte bekräfta hämtningen. {typeof navigator !== 'undefined' && !navigator.onLine ? 'Anslut till internet och försök igen.' : confirm.error.message}</p>}
    </section>
  );
}
