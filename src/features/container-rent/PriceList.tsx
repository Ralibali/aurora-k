import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { containerSize, type Container } from '@/features/containers/container';
import { parsePrice, priceText, rateKey, type Rate } from './rent';
import { useSaveRate } from './use-container-rent';

type Kind = Pick<Container, 'kind' | 'volume_m3'>;

export function PriceList({ containers, rates }: { containers: Kind[]; rates: Rate[] }) {
  const kinds = useMemo(() => {
    const found = new Map<string, { kind: Kind; count: number }>();
    for (const c of containers) {
      const key = rateKey(c);
      const row = found.get(key);
      if (row) row.count += 1; else found.set(key, { kind: c, count: 1 });
    }
    return [...found.entries()].sort(([a], [b]) => a.localeCompare(b, 'sv', { numeric: true }));
  }, [containers]);
  return (
    <section aria-label="Prislista" className="space-y-4 rounded-2xl border bg-card p-5">
      <div><h2 className="text-lg font-semibold">Prislista</h2><p className="mt-1 text-sm text-muted-foreground">Pris per dygn, exklusive moms. En kund kan ha eget pris och fria dygn, det ställer ni in på kundens sida.</p></div>
      <ul className="divide-y">{kinds.map(([key, { kind, count }]) => {
        const rate = rates.find(item => rateKey(item) === key);
        return <PriceRow key={`${key}:${rate?.day_price ?? ''}`} kind={kind} count={count} saved={rate ? Number(rate.day_price) : null} />;
      })}</ul>
    </section>
  );
}

function PriceRow({ kind, count, saved }: { kind: Kind; count: number; saved: number | null }) {
  const save = useSaveRate();
  const [text, setText] = useState(priceText(saved));
  const [error, setError] = useState('');
  const name = containerSize(kind) || 'Utan typ';
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const price = parsePrice(text);
    if (price === undefined) return setError('Skriv priset som ett tal, till exempel 45.');
    setError('');
    save.mutate({ kind: kind.kind, volume: kind.volume_m3, price });
  };
  return (
    <li className="py-3"><form onSubmit={submit} noValidate className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0"><p className="break-words font-medium">{name}</p><p className="text-sm text-muted-foreground">{count === 1 ? '1 container' : `${count} containrar`}</p></div>
      <div className="flex items-center gap-2"><Input aria-label={`Dygnspris för ${name}`} inputMode="decimal" placeholder="Inget pris" className="w-28 text-right" value={text} onChange={e => setText(e.target.value)} /><span className="text-sm text-muted-foreground">kr</span>
        <Button type="submit" variant="outline" disabled={save.isPending || text === priceText(saved)} aria-label={`Spara pris för ${name}`}>Spara</Button></div>
      {error && <p role="alert" className="w-full text-sm text-destructive">{error}</p>}
    </form></li>
  );
}
