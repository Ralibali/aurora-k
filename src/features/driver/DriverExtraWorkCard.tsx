import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, Wrench } from 'lucide-react';
import { toast } from 'sonner';

type Props = {
  assignmentId: string;
  companyId: string | null | undefined;
  customerId?: string | null;
  readOnly?: boolean;
};

export default function DriverExtraWorkCard({ assignmentId, companyId, customerId, readOnly }: Props) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [articleId, setArticleId] = useState<string>('');
  const [quantity, setQuantity] = useState('1');

  const { data: articles, isLoading: articlesLoading, isError: articlesError, refetch: refetchArticles } = useQuery({
    queryKey: ['driver-articles', companyId],
    enabled: !!companyId && !readOnly,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('articles')
        .select('id, name, unit, default_price, vat_rate')
        .eq('active', true)
        .order('name');
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: customerPrices } = useQuery({
    queryKey: ['driver-customer-prices', customerId],
    enabled: !!customerId && !readOnly,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('customer_price_lists')
        .select('article_id, price')
        .eq('customer_id', customerId as string);
      if (error) throw error;
      return data ?? [];
    },
  });

  const priceFor = (id: string) => {
    const custom = (customerPrices ?? []).find(p => p.article_id === id);
    if (custom) return Number(custom.price);
    const article = (articles ?? []).find(a => a.id === id);
    return Number(article?.default_price ?? 0);
  };

  const selectedArticle = (articles ?? []).find(a => a.id === articleId) ?? null;

  const { data: lines, isLoading } = useQuery({
    queryKey: ['assignment-articles', assignmentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('assignment_articles')
        .select('*')
        .eq('assignment_id', assignmentId)
        .order('created_at');
      if (error) throw error;
      return data ?? [];
    },
  });

  const total = useMemo(
    () => (lines ?? []).reduce((sum, line) => sum + Number(line.quantity) * Number(line.unit_price), 0),
    [lines],
  );

  const reset = () => {
    setArticleId('');
    setQuantity('1');
  };

  const addLine = useMutation({
    mutationFn: async () => {
      if (!companyId) throw new Error('Saknar företagskoppling');
      const article = (articles ?? []).find(a => a.id === articleId);
      if (!article) throw new Error('Välj ett tillval');
      const qty = Number(quantity.replace(',', '.'));
      if (!Number.isFinite(qty) || qty <= 0) throw new Error('Ange ett antal större än 0');
      const { error } = await supabase.from('assignment_articles').insert({
        assignment_id: assignmentId,
        company_id: companyId,
        article_id: article.id,
        name: article.name,
        unit: article.unit || 'st',
        quantity: qty,
        unit_price: priceFor(article.id),
        vat_rate: Number(article.vat_rate ?? 25),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Tillägget är registrerat och går vidare till fakturering');
      reset();
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: ['assignment-articles', assignmentId] });
    },
    onError: (error: Error) => toast.error(error.message || 'Kunde inte spara tillägget'),
  });

  const removeLine = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('assignment_articles').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Tillägget borttaget');
      queryClient.invalidateQueries({ queryKey: ['assignment-articles', assignmentId] });
    },
    onError: () => toast.error('Kunde inte ta bort tillägget'),
  });

  if (readOnly && !isLoading && !(lines ?? []).length) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Wrench className="h-4 w-4" /> Tillval
        </CardTitle>
        {!readOnly && (
          <p className="text-sm text-muted-foreground">
            Välj tillval från företagets prislista, t.ex. annan kran eller extra timmar. Priset är satt av administratören.
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {removeLine.isError && <p role="alert" className="text-sm text-destructive">Tillägget kunde inte tas bort. Försök igen.</p>}
        {(lines ?? []).length > 0 && (
          <div className="divide-y rounded-xl border">
            {(lines ?? []).map(line => (
              <div key={line.id} className="flex items-center gap-3 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{line.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {Number(line.quantity)} {line.unit} × {Number(line.unit_price).toLocaleString('sv-SE')} kr
                  </p>
                </div>
                <span className="font-mono text-sm">
                  {(Number(line.quantity) * Number(line.unit_price)).toLocaleString('sv-SE')} kr
                </span>
                {!readOnly && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Ta bort ${line.name}`}
                    onClick={() => removeLine.mutate(line.id)}
                    disabled={removeLine.isPending}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            ))}
            <div className="flex items-center justify-between px-3 py-2 text-sm font-semibold">
              <span>Summa tillägg (exkl. moms)</span>
              <span className="font-mono">{total.toLocaleString('sv-SE')} kr</span>
            </div>
          </div>
        )}

        {!readOnly && !open && (
          <Button type="button" variant="outline" className="h-12 w-full" onClick={() => setOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> Lägg till tillval
          </Button>
        )}

        {!readOnly && open && (
          <div className="space-y-3 rounded-xl border bg-muted/30 p-3">
            {addLine.isError && <p role="alert" className="text-sm text-destructive">{addLine.error instanceof Error ? addLine.error.message : 'Tillägget kunde inte sparas. Försök igen.'}</p>}
            {articlesLoading ? <p role="status" className="text-sm text-muted-foreground">Hämtar tillval…</p> : articlesError && !articles ? <div role="alert" className="text-sm text-destructive"><p>Tillvalen kunde inte hämtas.</p><Button type="button" variant="outline" className="mt-2" onClick={() => void refetchArticles()}>Försök igen</Button></div> : (articles ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Inga tillval är upplagda ännu. Kontakta din administratör.
              </p>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor={`extra-article-${assignmentId}`}>Välj tillval</Label>
                  <Select value={articleId} onValueChange={setArticleId}>
                    <SelectTrigger id={`extra-article-${assignmentId}`} className="h-12"><SelectValue placeholder="Välj tillval" /></SelectTrigger>
                    <SelectContent>
                      {(articles ?? []).map(article => (
                        <SelectItem key={article.id} value={article.id}>
                          {article.name} — {priceFor(article.id).toLocaleString('sv-SE')} kr/{article.unit}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`extra-qty-${assignmentId}`}>Antal {selectedArticle ? `(${selectedArticle.unit})` : ''}</Label>
                  <Input id={`extra-qty-${assignmentId}`} className="h-12" inputMode="decimal" value={quantity} onChange={e => setQuantity(e.target.value)} />
                </div>
                {selectedArticle && (
                  <p className="text-sm text-muted-foreground">
                    Pris enligt prislista: {priceFor(selectedArticle.id).toLocaleString('sv-SE')} kr/{selectedArticle.unit}
                  </p>
                )}
              </>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="ghost" className="h-12" disabled={addLine.isPending} onClick={() => { reset(); setOpen(false); }}>
                Avbryt
              </Button>
              <Button type="button" className="h-12" onClick={() => addLine.mutate()} disabled={addLine.isPending || !articleId}>
                Lägg till
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
