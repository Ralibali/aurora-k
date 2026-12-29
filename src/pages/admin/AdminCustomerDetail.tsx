import { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge } from '@/components/StatusBadge';
import { InvoiceStatusBadge } from '@/components/InvoiceStatusBadge';
import { useCustomer, useUpdateCustomer, useAssignments, useInvoices } from '@/hooks/useData';
import type { Tables, TablesUpdate } from '@/integrations/supabase/types';
import { useCustomerPriceList, useUpsertCustomerPrice, useDeleteCustomerPrice, useArticles } from '@/hooks/useNewFeatures';
import { pricingTypeLabels } from '@/lib/types';
import { formatSwedishDate, calculateDecimalHours } from '@/lib/format';
import { ArrowLeft, Save, Plus, Trash2, Link2, Copy, ExternalLink, Loader2, MessageCircle } from 'lucide-react';
import { AdminCustomerChat } from '@/components/admin/AdminCustomerChat';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { PUBLIC_SITE_URL } from '@/lib/constants';
import { toast } from 'sonner';
import { CustomerRentTerms } from '@/features/container-rent/CustomerRentTerms';
import { CustomerWaitingTerms } from '@/features/waiting-time/CustomerWaitingTerms';

export default function AdminCustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: customer, isLoading, isError, isFetching, refetch } = useCustomer(id);
  const assignmentQuery = useAssignments();
  const invoiceQuery = useInvoices();
  const { data: priceList } = useCustomerPriceList(id);
  const { data: articles } = useArticles();
  const updateCustomer = useUpdateCustomer();
  const upsertPrice = useUpsertCustomerPrice();
  const deletePrice = useDeleteCustomerPrice();

  const [form, setForm] = useState<TablesUpdate<'customers'> | null>(null);
  const [newPriceArticle, setNewPriceArticle] = useState('');
  const [newPriceValue, setNewPriceValue] = useState('');
  const [priceError, setPriceError] = useState('');

  useEffect(() => { setForm(null); setNewPriceArticle(''); setNewPriceValue(''); setPriceError(''); }, [id]);

  if (isLoading) {
    return <AdminLayout title="Kund"><div className="max-w-4xl space-y-4"><Skeleton className="h-8 w-32" /><Skeleton className="h-96 w-full" /></div></AdminLayout>;
  }

  if (!customer) {
    if (isError) return <AdminLayout title="Kund"><div role="alert" className="space-y-3 rounded-lg border bg-card p-6"><p>Kunduppgifterna kunde inte hämtas.</p><Button variant="outline" disabled={isFetching} onClick={() => void refetch()}>Försök igen</Button></div></AdminLayout>;
    return <AdminLayout title="Kund"><div className="text-center py-12 text-muted-foreground">Kunden hittades inte</div></AdminLayout>;
  }

  const f = form || customer;
  const setField = <K extends keyof TablesUpdate<'customers'>>(key: K, value: TablesUpdate<'customers'>[K]) => setForm(prev => ({ ...(prev || customer), [key]: value }));

  const customerAssignments = (assignmentQuery.data ?? []).filter(a => a.customer_id === id && a.status === 'completed');
  const customerInvoices = (invoiceQuery.data ?? []).filter(i => i.customer_id === id);

  const handleSave = () => {
    if (!form) return;
    updateCustomer.mutate({ id: customer.id, ...form });
  };

  return (
    <AdminLayout title={customer.name}>
      <div className="space-y-4 max-w-4xl">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Tillbaka
        </Button>

        <Tabs defaultValue="details">
          <TabsList>
            <TabsTrigger value="details">Uppgifter</TabsTrigger>
            <TabsTrigger value="portal" className="gap-1.5"><Link2 className="h-3.5 w-3.5" /> Portal</TabsTrigger>
            <TabsTrigger value="prices">Prislistor</TabsTrigger>
            <TabsTrigger value="deliveries">Leveranser</TabsTrigger>
            <TabsTrigger value="invoices">Fakturor</TabsTrigger>
            <TabsTrigger value="chat" className="gap-1.5"><MessageCircle className="h-3.5 w-3.5" /> Chatt</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="mt-4">
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="customer-name">Företagsnamn</Label>
                    <Input id="customer-name" value={f.name} onChange={e => setField('name', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customer-org_number">Organisationsnummer</Label>
                    <Input id="customer-org_number" value={f.org_number || ''} onChange={e => setField('org_number', e.target.value || null)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customer-invoice_address">Fakturaadress</Label>
                    <Input id="customer-invoice_address" value={f.invoice_address || ''} onChange={e => setField('invoice_address', e.target.value || null)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customer-visit_address">Besöksadress</Label>
                    <Input id="customer-visit_address" value={f.visit_address || ''} onChange={e => setField('visit_address', e.target.value || null)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customer-contact_person">Kontaktperson</Label>
                    <Input id="customer-contact_person" value={f.contact_person || ''} onChange={e => setField('contact_person', e.target.value || null)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customer-email">E-post</Label>
                    <Input id="customer-email" value={f.email || ''} onChange={e => setField('email', e.target.value || null)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customer-phone">Telefon</Label>
                    <Input id="customer-phone" value={f.phone || ''} onChange={e => setField('phone', e.target.value || null)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customer-payment_terms_days">Betalningsvillkor (dagar)</Label>
                    <Input id="customer-payment_terms_days" type="number" value={f.payment_terms_days} onChange={e => setField('payment_terms_days', parseInt(e.target.value) || 30)} />
                  </div>
                </div>

                <div className="border-t pt-4">
                  <Label className="text-base font-semibold mb-3 block">Prissättning</Label>
                  <div className="flex flex-wrap gap-3 mb-3">
                    {(['per_delivery', 'per_hour', 'manual'] as const).map(t => (
                      <label key={t} className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer ${f.pricing_type === t ? 'border-primary bg-primary/5' : 'border-border'}`}>
                        <input type="radio" name="pricing" checked={f.pricing_type === t} onChange={() => setField('pricing_type', t)} className="accent-primary" />
                        <span className="text-sm">{pricingTypeLabels[t]}</span>
                      </label>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="customer-price_per_delivery">Pris per leverans (kr)</Label>
                      <Input id="customer-price_per_delivery" type="number" value={f.price_per_delivery ?? ''} onChange={e => setField('price_per_delivery', e.target.value ? parseFloat(e.target.value) : null)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="customer-price_per_hour">Timpris (kr)</Label>
                      <Input id="customer-price_per_hour" type="number" value={f.price_per_hour ?? ''} onChange={e => setField('price_per_hour', e.target.value ? parseFloat(e.target.value) : null)} />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="customer-notes">Anteckningar</Label>
                  <Textarea id="customer-notes" value={f.notes || ''} onChange={e => setField('notes', e.target.value || null)} />
                </div>

                <Button onClick={handleSave} disabled={updateCustomer.isPending}>
                  <Save className="h-4 w-4 mr-1" /> {updateCustomer.isPending ? 'Sparar...' : 'Spara'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="portal" className="mt-4">
            <CustomerPortalSection key={id} customerId={id!} />
          </TabsContent>

          <TabsContent value="prices" className="mt-4 space-y-4">
            <CustomerRentTerms key={`rent-${customer.id}`} customer={customer} />
            <CustomerWaitingTerms key={customer.id} customer={customer} />
            <Card>
              <CardContent className="pt-6 space-y-4">
                <p className="text-sm text-muted-foreground">Ange kundspecifika priser för artiklar. Dessa priser används istället för standardpriset vid fakturering.</p>
                <div className="flex flex-wrap gap-2 items-end">
                  <div className="space-y-1 min-w-0 basis-full sm:flex-1 sm:basis-auto">
                    <Label htmlFor="customer-price-article" className="text-xs">Artikel</Label>
                    <Select value={newPriceArticle} onValueChange={setNewPriceArticle} disabled={upsertPrice.isPending}>
                      <SelectTrigger id="customer-price-article" className="h-9"><SelectValue placeholder="Välj artikel" /></SelectTrigger>
                      <SelectContent>
                        {(articles ?? []).map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1 w-32">
                    <Label htmlFor="customer-price-value" className="text-xs">Pris (kr)</Label>
                    <Input id="customer-price-value" type="number" min="0" step="0.01" value={newPriceValue} onChange={e => setNewPriceValue(e.target.value)} disabled={upsertPrice.isPending} className="h-9" />
                  </div>
                  <Button size="sm" className="h-9" aria-label="Spara kundpris" disabled={upsertPrice.isPending || !newPriceArticle || !newPriceValue || !Number.isFinite(Number(newPriceValue)) || Number(newPriceValue) < 0} onClick={() => {
                    if (newPriceArticle && newPriceValue && id && !upsertPrice.isPending) {
                      setPriceError('');
                      upsertPrice.mutate({ customer_id: id, article_id: newPriceArticle, price: parseFloat(newPriceValue) }, {
                        onSuccess: () => { setNewPriceArticle(''); setNewPriceValue(''); },
                        onError: () => setPriceError('Kundpriset kunde inte sparas. Dina uppgifter finns kvar, försök igen.'),
                      });
                    }
                  }}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {priceError && <p role="alert" className="text-sm text-destructive">{priceError}</p>}
                {priceList && priceList.length > 0 && (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Artikel</TableHead>
                        <TableHead className="text-right">Standardpris</TableHead>
                        <TableHead className="text-right">Kundpris</TableHead>
                        <TableHead className="w-[60px]" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {priceList.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="font-medium">{p.article?.name}</TableCell>
                          <TableCell className="text-right text-muted-foreground font-mono">{p.article?.default_price} kr</TableCell>
                          <TableCell className="text-right font-medium font-mono">{p.price} kr</TableCell>
                          <TableCell>
                            <Button variant="ghost" size="icon" aria-label={`Ta bort kundpris för ${p.article?.name ?? 'artikel'}`} disabled={deletePrice.isPending} onClick={() => deletePrice.mutate(p.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="deliveries" className="mt-4">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Datum</TableHead>
                      <TableHead>Uppdrag</TableHead>
                      <TableHead>Förare</TableHead>
                      <TableHead>Tid</TableHead>
                      <TableHead className="text-right">Belopp</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {assignmentQuery.isLoading && <TableRow><TableCell colSpan={5}><p role="status">Hämtar leveranser…</p></TableCell></TableRow>}
                    {assignmentQuery.isError && <TableRow><TableCell colSpan={5}><p role="alert">Leveranserna kunde inte hämtas.</p><Button variant="outline" className="mt-3" disabled={assignmentQuery.isFetching} onClick={() => void assignmentQuery.refetch()}>Försök igen</Button></TableCell></TableRow>}
                    {assignmentQuery.isSuccess && customerAssignments.length === 0 && (
                      <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">Inga leveranser</TableCell></TableRow>
                    )}
                    {customerAssignments.map(a => {
                      const hours = a.actual_start && a.actual_stop ? calculateDecimalHours(a.actual_start, a.actual_stop) : 0;
                      const amount = customer.pricing_type === 'per_delivery' ? (customer.price_per_delivery || 0) :
                        customer.pricing_type === 'per_hour' ? hours * (customer.price_per_hour || 0) : 0;
                      return (
                        <TableRow key={a.id}>
                          <TableCell className="font-mono text-sm">{a.actual_start ? formatSwedishDate(a.actual_start) : '–'}</TableCell>
                          <TableCell className="font-medium">{a.title}</TableCell>
                          <TableCell>{a.driver?.full_name}</TableCell>
                          <TableCell className="font-mono text-sm">{hours}h</TableCell>
                          <TableCell className="text-right font-mono">{amount > 0 ? `${amount.toFixed(0)} kr` : '–'}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="invoices" className="mt-4">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fakturanr</TableHead>
                      <TableHead>Datum</TableHead>
                      <TableHead>Förfallodatum</TableHead>
                      <TableHead className="text-right">Belopp</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoiceQuery.isLoading && <TableRow><TableCell colSpan={5}><p role="status">Hämtar fakturor…</p></TableCell></TableRow>}
                    {invoiceQuery.isError && <TableRow><TableCell colSpan={5}><p role="alert">Fakturorna kunde inte hämtas.</p><Button variant="outline" className="mt-3" disabled={invoiceQuery.isFetching} onClick={() => void invoiceQuery.refetch()}>Försök igen</Button></TableCell></TableRow>}
                    {invoiceQuery.isSuccess && customerInvoices.length === 0 && (
                      <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">Inga fakturor</TableCell></TableRow>
                    )}
                    {customerInvoices.map(inv => (
                      <TableRow key={inv.id}>
                        <TableCell className="font-mono text-sm">#{inv.invoice_number}</TableCell>
                        <TableCell className="font-mono text-sm">{inv.invoice_date}</TableCell>
                        <TableCell className="font-mono text-sm">{inv.due_date}</TableCell>
                        <TableCell className="text-right font-mono">{inv.total_inc_vat.toFixed(0)} kr</TableCell>
                        <TableCell><InvoiceStatusBadge status={inv.status} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="chat" className="mt-4">
            <AdminCustomerChat customerId={id!} customerName={customer.name} />
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}

function CustomerPortalSection({ customerId }: { customerId: string }) {
  const [tokens, setTokens] = useState<Tables<'customer_access_tokens'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadTokens = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const { data, error } = await supabase
        .from('customer_access_tokens')
        .select('*')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setTokens(data ?? []);
    } catch { setLoadError(true); }
    finally { setLoading(false); }
  }, [customerId]);

  useEffect(() => { void loadTokens(); }, [loadTokens]);

  const generateToken = async () => {
    if (generating) return;
    setGenerating(true);
    try {
      const { data, error } = await supabase
        .from('customer_access_tokens')
        .insert({ customer_id: customerId })
        .select()
        .single();
      if (error) throw error;
      setTokens(prev => [data, ...prev]);
      toast.success('Portallänk skapad!');
    } catch { toast.error('Kunde inte generera länk. Försök igen.'); }
    finally { setGenerating(false); }
  };

  const getPortalUrl = (token: string) => `${PUBLIC_SITE_URL}/portal?token=${token}`;

  const copyLink = async (token: string) => {
    try {
      await navigator.clipboard.writeText(getPortalUrl(token));
      toast.success('Länk kopierad!');
    } catch { toast.error('Länken kunde inte kopieras. Öppna portalen och kopiera adressen därifrån.'); }
  };

  const deleteToken = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      const { error } = await supabase.from('customer_access_tokens').delete().eq('id', id);
      if (error) throw error;
      setTokens(prev => prev.filter(t => t.id !== id));
      toast.success('Länk borttagen');
    } catch { toast.error('Länken kunde inte tas bort. Den finns kvar, försök igen.'); }
    finally { setDeletingId(null); }
  };

  return (
    <Card>
      <CardContent className="pt-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">Kundportal</p>
            <p className="text-xs text-muted-foreground mt-0.5">Generera en unik länk som kunden kan använda för att se sina uppdrag, beställningar och fakturor.</p>
          </div>
          <Button size="sm" onClick={() => void generateToken()} disabled={generating || loading || loadError}>
            {generating ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Plus className="h-3.5 w-3.5 mr-1" />}
            Ny länk
          </Button>
        </div>

        {loading && <p role="status" className="text-sm text-muted-foreground">Hämtar portallänkar…</p>}
        {loadError && <div role="alert" className="space-y-3 rounded-lg border p-4 text-sm"><p>Portallänkarna kunde inte hämtas.</p><Button variant="outline" disabled={loading} onClick={() => void loadTokens()}>Försök igen</Button></div>}
        {tokens.length === 0 && !loading && !loadError && (
          <div className="border-2 border-dashed rounded-lg py-8 text-center">
            <Link2 className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Inga portallänkar ännu</p>
            <p className="text-xs text-muted-foreground/60 mt-1">Skapa en länk som du kan dela med kunden</p>
          </div>
        )}

        {tokens.length > 0 && (
          <div className="space-y-2">
            {tokens.map(t => {
              const expired = t.expires_at && new Date(t.expires_at) < new Date();
              return (
                <div key={t.id} className="flex flex-wrap items-center gap-2 p-3 rounded-lg border bg-muted/30">
                  <div className="min-w-0 basis-full sm:flex-1 sm:basis-auto">
                    <div className="flex items-center gap-2">
                      <code className="text-[11px] font-mono text-muted-foreground truncate block max-w-[300px]">
                        {getPortalUrl(t.token)}
                      </code>
                      {expired && <span className="text-[10px] text-destructive font-medium">Utgången</span>}
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">
                      Skapad {new Date(t.created_at).toLocaleDateString('sv-SE')}
                      {t.expires_at && ` · Giltig t.o.m. ${new Date(t.expires_at).toLocaleDateString('sv-SE')}`}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" className="shrink-0 h-8 w-8" onClick={() => void copyLink(t.token)} title="Kopiera länk" aria-label="Kopiera portallänk">
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <Button asChild variant="ghost" size="icon" className="shrink-0 h-8 w-8"><a href={getPortalUrl(t.token)} target="_blank" rel="noopener noreferrer" aria-label="Öppna kundportal i ny flik"><ExternalLink className="h-3.5 w-3.5" /></a></Button>
                  <Button variant="ghost" size="icon" className="shrink-0 h-8 w-8 text-destructive" disabled={Boolean(deletingId)} onClick={() => void deleteToken(t.id)} title="Ta bort" aria-label="Ta bort portallänk">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
