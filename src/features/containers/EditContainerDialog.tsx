import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { parseVolume, type Container } from './container';
import { useEditContainer } from './use-containers';

export function EditContainerDialog({ container, onClose }: { container: Container; onClose: () => void }) {
  const edit = useEditContainer();
  const [number, setNumber] = useState(container.number);
  const [kind, setKind] = useState(container.kind);
  const [volume, setVolume] = useState(container.volume_m3 === null ? '' : String(container.volume_m3).replace('.', ','));
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const save = async (archived: boolean) => {
    const parsed = parseVolume(volume);
    if (!number.trim()) { setError('Skriv containerns nummer.'); return; }
    if (parsed === undefined) { setError('Skriv volymen som ett tal, till exempel 10.'); return; }
    try { await edit.mutateAsync({ id: container.id, number, kind, volume: parsed, archived }); onClose(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Ändringen sparades inte. Försök igen.'); }
  };
  return (
    <Dialog open onOpenChange={value => { if (!value && !edit.isPending) onClose(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Ändra {container.number}</DialogTitle><DialogDescription>QR-koden fungerar även om du byter nummer.</DialogDescription></DialogHeader>
        <form className="space-y-4" noValidate onSubmit={event => { event.preventDefault(); void save(!!container.archived_at); }}>
          <div className="space-y-2"><Label htmlFor="edit-number">Nummer</Label><Input id="edit-number" maxLength={40} value={number} onChange={e => setNumber(e.target.value)} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="edit-kind">Typ</Label><Input id="edit-kind" maxLength={80} value={kind} onChange={e => setKind(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="edit-volume">Volym (m³)</Label><Input id="edit-volume" inputMode="decimal" value={volume} onChange={e => setVolume(e.target.value)} /></div>
          </div>
          {error && <p role="alert" className="rounded-xl border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          <Button type="submit" className="h-12 w-full" disabled={edit.isPending}>{edit.isPending ? 'Sparar…' : 'Spara'}</Button>
          {container.archived_at
            ? <Button type="button" variant="outline" className="h-12 w-full" disabled={edit.isPending} onClick={() => void save(false)}>Lägg tillbaka i registret</Button>
            : confirm
              ? <div className="space-y-3 rounded-xl border p-4"><p className="text-sm">{container.number} försvinner ur listan. Historiken finns kvar när någon skannar QR-koden.</p><div className="flex flex-wrap gap-2"><Button type="button" variant="destructive" disabled={edit.isPending} onClick={() => void save(true)}>Ta bort ur registret</Button><Button type="button" variant="outline" onClick={() => setConfirm(false)}>Behåll</Button></div></div>
              : <Button type="button" variant="ghost" className="h-12 w-full text-destructive" onClick={() => setConfirm(true)}>Ta bort ur registret…</Button>}
        </form>
      </DialogContent>
    </Dialog>
  );
}
