import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { numberSeries, parseNumbers, parseVolume } from './container';
import { useRegisterContainers } from './use-containers';

export function AddContainersDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const register = useRegisterContainers();
  const [first, setFirst] = useState('');
  const [count, setCount] = useState('');
  const [list, setList] = useState('');
  const [kind, setKind] = useState('');
  const [volume, setVolume] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const numbers = parseNumbers(list);

  const addSeries = () => {
    const series = numberSeries(first, Number(count));
    if (!series.length) { setError('Första numret ska sluta med en siffra, till exempel C-001. Antalet kan vara 1 till 500.'); return; }
    setList([...numbers, ...series].join('\n')); setFirst(''); setCount(''); setError('');
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (register.isPending) return;
    const parsed = parseVolume(volume);
    if (!numbers.length) { setError('Skriv minst ett containernummer.'); return; }
    if (parsed === undefined) { setError('Skriv volymen som ett tal, till exempel 10.'); return; }
    try {
      await register.mutateAsync({ numbers, kind, volume: parsed, address });
      setList(''); setKind(''); setVolume(''); setAddress(''); setError('');
      onOpenChange(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Containrarna sparades inte. Försök igen.'); }
  };

  return (
    <Dialog open={open} onOpenChange={value => { if (!register.isPending) onOpenChange(value); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>Lägg till containrar</DialogTitle><DialogDescription>Alla i listan får samma typ, volym och plats. Lägg till en grupp i taget om de skiljer sig.</DialogDescription></DialogHeader>
        <form onSubmit={save} className="space-y-4" noValidate>
          <fieldset className="grid grid-cols-[1fr_6rem] items-end gap-3 rounded-xl border p-4">
            <legend className="px-1 text-sm font-medium">Fyll i en nummerserie</legend>
            <div className="space-y-2"><Label htmlFor="series-first">Första numret</Label><Input id="series-first" placeholder="C-001" value={first} onChange={e => setFirst(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="series-count">Antal</Label><Input id="series-count" inputMode="numeric" placeholder="100" value={count} onChange={e => setCount(e.target.value)} /></div>
            <Button type="button" variant="outline" className="col-span-2 h-11" onClick={addSeries}>Fyll i listan</Button>
          </fieldset>
          <div className="space-y-2"><Label htmlFor="container-numbers">Containernummer, ett per rad</Label><Textarea id="container-numbers" rows={5} value={list} onChange={e => { setList(e.target.value); setError(''); }} /><p className="text-sm text-muted-foreground" role="status">{numbers.length === 1 ? '1 nummer' : `${numbers.length} nummer`}</p></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="container-kind">Typ</Label><Input id="container-kind" maxLength={80} placeholder="Öppen, täckt, lastväxlare" value={kind} onChange={e => setKind(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="container-volume">Volym (m³)</Label><Input id="container-volume" inputMode="decimal" value={volume} onChange={e => setVolume(e.target.value)} /></div>
            <div className="space-y-2 sm:col-span-2"><Label htmlFor="container-place">Plats på gården (valfritt)</Label><Input id="container-place" maxLength={300} value={address} onChange={e => setAddress(e.target.value)} /></div>
          </div>
          <p className="text-sm text-muted-foreground">Nya containrar börjar på gården. Öppna sedan dem som står ute och välj Lämna hos kund.</p>
          {error && <p role="alert" className="rounded-xl border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          <Button type="submit" className="h-12 w-full" disabled={register.isPending}>{register.isPending ? 'Sparar…' : 'Lägg till'}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
