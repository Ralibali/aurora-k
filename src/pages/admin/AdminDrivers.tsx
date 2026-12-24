import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useVehicles } from '@/hooks/useNewFeatures';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { AdminLayout } from '@/components/AdminLayout';
import { DriverViewPreview } from '@/features/driver/DriverViewPreview';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useDrivers, useAssignments, useDriverCompensations, useUpsertDriverCompensation } from '@/hooks/useData';
import { Plus, DollarSign, Save, Search, Briefcase, Users, Mail, Calendar, Send, Clock, CheckCircle2, RefreshCw, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { PUBLIC_SITE_URL } from '@/lib/constants';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { getStockholmDateKey, getStockholmWeekKeys } from '@/features/dispatch/dispatch-utils';

import { format } from 'date-fns';
import { sv } from 'date-fns/locale';
import { useDemoMode } from '@/hooks/useDemoMode';
import { demoDriversFull } from '@/lib/demo-data';
import type { Database } from '@/integrations/supabase/types';

const COMP_LABELS: Record<string, string> = {
  hourly: 'Timbaserad',
  per_assignment: 'Per uppdrag',
  monthly: 'Månadslön',
};

const AVATAR_COLORS = [
  'bg-blue-600', 'bg-emerald-600', 'bg-violet-600',
  'bg-amber-600', 'bg-rose-600', 'bg-cyan-600',
];

function avatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

type DriverRow = NonNullable<ReturnType<typeof useDrivers>['data']>[number];
type AssignmentRow = NonNullable<ReturnType<typeof useAssignments>['data']>[number];
type CompRow = NonNullable<ReturnType<typeof useDriverCompensations>['data']>[number];
type CompType = Database['public']['Enums']['compensation_type'];
function toCompType(value: string | null | undefined): CompType {
  return value === 'per_assignment' || value === 'monthly' ? value : 'hourly';
}

/* ── Compensation Dialog ── */
function CompensationDialog({ driverId, driverName, existing }: { driverId: string; driverName: string; existing?: CompRow }) {
  const [open, setOpen] = useState(false);
  const [compType, setCompType] = useState<CompType>(existing?.compensation_type ?? 'hourly');
  const [hourlyRate, setHourlyRate] = useState(String(existing?.hourly_rate ?? '0'));
  const [perAssignmentRate, setPerAssignmentRate] = useState(String(existing?.per_assignment_rate ?? '0'));
  const [monthlySalary, setMonthlySalary] = useState(String(existing?.monthly_salary ?? '0'));
  const [taxTable, setTaxTable] = useState(existing?.tax_table ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const upsert = useUpsertDriverCompensation();

  useEffect(() => {
    if (existing) {
      setCompType(existing.compensation_type ?? 'hourly');
      setHourlyRate(String(existing.hourly_rate ?? '0'));
      setPerAssignmentRate(String(existing.per_assignment_rate ?? '0'));
      setMonthlySalary(String(existing.monthly_salary ?? '0'));
      setTaxTable(existing.tax_table ?? '');
      setNotes(existing.notes ?? '');
    }
  }, [existing]);

  const handleSave = () => {
    upsert.mutate({
      driver_id: driverId, compensation_type: compType,
      hourly_rate: parseFloat(hourlyRate) || 0, per_assignment_rate: parseFloat(perAssignmentRate) || 0,
      monthly_salary: parseFloat(monthlySalary) || 0, tax_table: taxTable || null, notes: notes || null,
    }, {
      onSuccess: () => { toast.success(`Löneuppgifter sparade för ${driverName}`); setOpen(false); },
      onError: (err) => toast.error('Kunde inte spara: ' + err.message),
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-xs"><DollarSign className="h-3.5 w-3.5 mr-1" /> Lön</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Löneuppgifter – {driverName}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Ersättningstyp</Label>
            <Select value={compType} onValueChange={(v) => setCompType(toCompType(v))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="hourly">Timbaserad (kr/timme)</SelectItem>
                <SelectItem value="per_assignment">Per uppdrag (kr/uppdrag)</SelectItem>
                <SelectItem value="monthly">Månadslön (kr/månad)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {compType === 'hourly' && (
            <div className="space-y-2"><Label>Timpris (kr)</Label><Input type="number" min="0" step="0.01" value={hourlyRate} onChange={e => setHourlyRate(e.target.value)} /></div>
          )}
          {compType === 'per_assignment' && (
            <div className="space-y-2"><Label>Pris per uppdrag (kr)</Label><Input type="number" min="0" step="0.01" value={perAssignmentRate} onChange={e => setPerAssignmentRate(e.target.value)} /></div>
          )}
          {compType === 'monthly' && (
            <div className="space-y-2"><Label>Månadslön (kr)</Label><Input type="number" min="0" step="0.01" value={monthlySalary} onChange={e => setMonthlySalary(e.target.value)} /></div>
          )}
          <div className="space-y-2"><Label>Skattetabell (valfritt)</Label><Input value={taxTable} onChange={e => setTaxTable(e.target.value)} placeholder="T.ex. Tabell 30, kolumn 1" /></div>
          <div className="space-y-2"><Label>Anteckningar (valfritt)</Label><Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Extra löneinfo..." rows={3} /></div>
          <Button onClick={handleSave} className="w-full" disabled={upsert.isPending}>
            <Save className="h-4 w-4 mr-1" /> {upsert.isPending ? 'Sparar...' : 'Spara löneuppgifter'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ── Create Driver Modal ── */
function CreateDriverModal({ companyId }: { companyId: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const qc = useQueryClient();

  const handleSubmit = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      toast.error('Fyll i alla fält');
      return;
    }
    if (password.length < 6) {
      toast.error('Lösenordet måste vara minst 6 tecken');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('create-driver', {
        body: { email: email.trim(), full_name: name.trim(), password, company_id: companyId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast.success(`${name.trim()} har registrerats som förare`);
      qc.invalidateQueries({ queryKey: ['drivers'] });
      setOpen(false);
      setName('');
      setEmail('');
      setPassword('');
    } catch (err) {
      toast.error('Kunde inte skapa förare: ' + (err instanceof Error ? err.message : 'Okänt fel'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Plus className="h-4 w-4 mr-1" /> Lägg till förare</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Registrera ny förare</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Skapa ett konto åt föraren direkt. De kan logga in med uppgifterna du anger.</p>
          <div className="space-y-2">
            <Label htmlFor="create-driver-name">Namn</Label>
            <Input id="create-driver-name" autoComplete="name" placeholder="Förnamn Efternamn" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="create-driver-email">E-post</Label>
            <Input id="create-driver-email" autoComplete="email" type="email" placeholder="forare@exempel.se" value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="create-driver-password">Lösenord</Label>
            <div className="relative">
              <Input id="create-driver-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Minst 6 tecken" value={password} onChange={e => setPassword(e.target.value)} className="pr-12" />
              <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0" aria-label={showPassword ? 'Dölj lösenord' : 'Visa lösenord'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</Button>
            </div>
          </div>
          <Button onClick={handleSubmit} className="w-full" disabled={submitting}>
            <Plus className="h-4 w-4 mr-1" /> {submitting ? 'Skapar...' : 'Skapa förarkonto'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ── Invite Driver Modal ── */
function InviteDriverModal({ companyId, onCreated }: { companyId: string; onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();

  const handleSubmit = async () => {
    if (!email.trim()) {
      toast.error('Ange en e-postadress');
      return;
    }

    setSubmitting(true);
    let invitationSaved = false;
    try {
      const { data: inserted, error: insertErr } = await supabase
        .from('invitations')
        .insert({
          company_id: companyId,
          email: email.trim(),
          name: name.trim() || null,
        })
        .select('token')
        .single();

      if (insertErr || !inserted?.token) throw insertErr || new Error('Kunde inte skapa inbjudan');
      invitationSaved = true;

      const joinUrl = `${PUBLIC_SITE_URL}/join?token=${inserted.token}`;
      const adminName = user?.user_metadata?.full_name || 'Admin';

      // Get company name
      const { data: settings } = await supabase
        .from('settings')
        .select('company_name')
        .eq('company_id', companyId)
        .maybeSingle();

      const { error: mailError } = await supabase.functions.invoke('send-email', {
        body: {
          to: email.trim(),
          templateName: 'driver-invite',
          templateData: {
            adminName,
            companyName: settings?.company_name || 'Ditt företag',
            joinUrl,
          },
        },
      });

      if (mailError) throw new Error('Inbjudan är sparad, men mejlet kunde inte skickas. Försök skicka igen från inbjudningslistan.');
      toast.success(`Inbjudan skickad till ${email.trim()}`);
    } catch (err) {
      if (invitationSaved) toast.warning('Inbjudan är sparad, men mejlet kunde inte skickas. Använd Skicka igen i inbjudningslistan.');
      else toast.error('Kunde inte skapa inbjudan: ' + (err instanceof Error ? err.message : 'Okänt fel'));
    } finally {
      if (invitationSaved) { setOpen(false); setName(''); setEmail(''); onCreated(); }
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline"><Send className="h-4 w-4 mr-1" /> Bjud in</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Bjud in förare via e-post</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Skicka en inbjudningslänk via e-post. Föraren skapar sitt eget konto.</p>
          <div className="space-y-2">
            <Label htmlFor="invite-driver-name">Namn (valfritt)</Label>
            <Input id="invite-driver-name" autoComplete="name" placeholder="Förnamn Efternamn" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="invite-driver-email">E-post</Label>
            <Input id="invite-driver-email" autoComplete="email" type="email" placeholder="forare@exempel.se" value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <Button onClick={handleSubmit} className="w-full" disabled={submitting}>
            <Send className="h-4 w-4 mr-1" /> {submitting ? 'Skickar...' : 'Skicka inbjudan'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ── Driver Detail Sheet ── */
function DriverDetailSheet({
  driver, assignments: allAssignments, assignmentsAvailable, onClose
}: {
  driver: DriverRow | (typeof demoDriversFull)[number];
  assignments: AssignmentRow[];
  assignmentsAvailable: boolean;
  onClose: () => void;
}) {
  const today = getStockholmDateKey();
  const week = getStockholmWeekKeys();

  const todayAssignments = (allAssignments ?? []).filter(
    a => a.assigned_driver_id === driver.id && getStockholmDateKey(a.scheduled_start) === today
  );

  const weekAssignments = (allAssignments ?? []).filter(
    a => a.assigned_driver_id === driver.id && Boolean(a.actual_start) && getStockholmDateKey(a.actual_start!) >= week.start && getStockholmDateKey(a.actual_start!) <= week.end
  );

  const weekHours = weekAssignments.reduce((sum, a) => {
    if (a.actual_start && a.actual_stop) {
      return sum + Math.max(0, (new Date(a.actual_stop).getTime() - new Date(a.actual_start).getTime()) / 3600000);
    }
    return sum;
  }, 0);

  const [deactivating, setDeactivating] = useState(false);
  const qc = useQueryClient();

  const handleDeactivate = async () => {
    if (!confirm(`Markera ${driver.full_name} som ej tillgänglig för nya uppdrag?`)) return;
    setDeactivating(true);
    try {
      const { error } = await supabase.from('profiles').update({ is_available: false }).eq('id', driver.id);
      if (error) throw error;
      toast.success(`${driver.full_name} är markerad som ej tillgänglig`);
      qc.invalidateQueries({ queryKey: ['drivers'] });
      onClose();
    } catch {
      toast.error('Kunde inte ändra tillgängligheten. Försök igen.');
    } finally {
      setDeactivating(false);
    }
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm ${avatarColor(driver.full_name)}`}>
              {getInitials(driver.full_name)}
            </div>
            {driver.full_name}
          </SheetTitle>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span className="min-w-0 break-all">{driver.email}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span>Ansluten {format(new Date(driver.created_at), 'd MMM yyyy', { locale: sv })}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Briefcase className="h-4 w-4 text-muted-foreground" />
              <span>Förare</span>
            </div>
          </div>

          {/* Week hours */}
          <div className="bg-muted/50 rounded-lg p-4">
            <p className="text-xs text-muted-foreground mb-1">Denna veckas timmar</p>
            <p className="text-2xl font-mono font-bold">{assignmentsAvailable ? `${weekHours.toLocaleString('sv-SE', { maximumFractionDigits: 1 })} h` : '–'}</p>
          </div>

          {/* Today's assignments */}
          <div>
            <h4 className="text-sm font-semibold mb-3">Dagens uppdrag{assignmentsAvailable ? ` (${todayAssignments.length})` : ''}</h4>
            {!assignmentsAvailable ? (
              <p className="text-sm text-muted-foreground">Uppdragsuppgifterna är inte tillgängliga just nu.</p>
            ) : todayAssignments.length === 0 ? (
              <p className="text-sm text-muted-foreground">Inga uppdrag idag</p>
            ) : (
              <div className="space-y-2">
                {todayAssignments.map(a => (
                  <div key={a.id} className="bg-card border rounded-lg p-3">
                    <p className="text-sm font-medium">{a.title}</p>
                    <p className="text-xs text-muted-foreground">{a.address}</p>
                    <Badge variant={a.status === 'completed' ? 'default' : a.status === 'active' ? 'secondary' : 'outline'} className="mt-1 text-xs">
                      {a.status === 'completed' ? 'Slutfört' : a.status === 'active' ? 'Aktiv' : 'Planerat'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Deactivate */}
          <div className="pt-4 border-t">
            <Button variant="outline" className="w-full" onClick={handleDeactivate} disabled={deactivating}>
              {deactivating ? 'Sparar…' : 'Markera som ej tillgänglig'}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ── Filter pills ── */
const filters = [
  { key: 'all', label: 'Alla' },
  { key: 'available', label: 'Lediga' },
  { key: 'active', label: 'Aktiva' },
  { key: 'inactive', label: 'Utan uppdrag idag' },
] as const;

/* ── Invitations List ── */
function InvitationsList({ companyId }: { companyId: string }) {
  const [invitations, setInvitations] = useState<Database['public']['Tables']['invitations']['Row'][]>([]);
  const [loading, setLoading] = useState(true);
  const [resending, setResending] = useState<string | null>(null);
  const { user } = useAuth();

  const fetchInvitations = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('invitations')
      .select('*')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false });
    setInvitations(data ?? []);
    setLoading(false);
  }, [companyId]);

  useEffect(() => { void fetchInvitations(); }, [fetchInvitations]);

  const handleResend = async (inv) => {
    setResending(inv.id);
    try {
      const joinUrl = `${PUBLIC_SITE_URL}/join?token=${inv.token}`;
      const adminName = user?.user_metadata?.full_name || 'Admin';
      const { data: settings } = await supabase
        .from('settings')
        .select('company_name')
        .eq('company_id', companyId)
        .maybeSingle();

      const { error: mailError } = await supabase.functions.invoke('send-email', {
        body: {
          to: inv.email,
          templateName: 'driver-invite',
          templateData: {
            adminName,
            companyName: settings?.company_name || 'Ditt företag',
            joinUrl,
          },
        },
      });
      if (mailError) throw new Error('Mejlet kunde inte skickas. Inbjudan finns kvar, försök igen.');
      toast.success(`Inbjudan skickad igen till ${inv.email}`);
    } catch {
      toast.error('Mejlet kunde inte skickas. Inbjudan finns kvar, försök igen.');
    } finally {
      setResending(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 rounded-lg" />)}
      </div>
    );
  }

  if (invitations.length === 0) {
    return (
      <div className="bg-card rounded-lg border border-dashed border-border p-12 text-center">
        <Mail className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
        <p className="text-sm font-medium text-muted-foreground">Inga inbjudningar skickade ännu</p>
      </div>
    );
  }

  const pending = invitations.filter(i => !i.accepted_at);
  const accepted = invitations.filter(i => i.accepted_at);

  return (
    <div className="space-y-6">
      {pending.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
            <Clock className="h-4 w-4" /> Väntande ({pending.length})
          </h4>
          <div className="space-y-2">
            {pending.map(inv => (
              <div key={inv.id} className="bg-card border border-border rounded-lg p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{inv.name || inv.email}</p>
                  {inv.name && <p className="text-xs text-muted-foreground truncate">{inv.email}</p>}
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Skickad {format(new Date(inv.created_at), 'd MMM yyyy, HH:mm', { locale: sv })}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="outline" className="text-xs text-amber-600 border-amber-300 bg-amber-50 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800">
                    Väntande
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleResend(inv)}
                    disabled={resending === inv.id}
                    className="text-xs"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 mr-1 ${resending === inv.id ? 'animate-spin' : ''}`} />
                    Skicka igen
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {accepted.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" /> Accepterade ({accepted.length})
          </h4>
          <div className="space-y-2">
            {accepted.map(inv => (
              <div key={inv.id} className="bg-card border border-border rounded-lg p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{inv.name || inv.email}</p>
                  {inv.name && <p className="text-xs text-muted-foreground truncate">{inv.email}</p>}
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Accepterad {format(new Date(inv.accepted_at), 'd MMM yyyy, HH:mm', { locale: sv })}
                  </p>
                </div>
                <Badge variant="outline" className="text-xs text-green-600 border-green-300 bg-green-50 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800">
                  Accepterad
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminDrivers() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedDriver, setSelectedDriver] = useState<DriverRow | (typeof demoDriversFull)[number] | null>(null);
  const [activeTab, setActiveTab] = useState('drivers');
  const [invitationRevision, setInvitationRevision] = useState(0);

  const { companyId } = useAuth();
  const { data: drivers, isLoading, isError, isFetching, refetch } = useDrivers();
  const { data: assignments, isSuccess: assignmentsAvailable, isError: assignmentsError, isFetching: assignmentsFetching, refetch: refetchAssignments } = useAssignments();
  const { data: vehicles } = useVehicles();
  const { data: compensations } = useDriverCompensations();
  const qc = useQueryClient();
  const { enabled: demoEnabled } = useDemoMode();

  useEffect(() => {
    if (!assignmentsAvailable && ['active', 'inactive'].includes(filter)) setFilter('all');
  }, [assignmentsAvailable, filter]);

  const effectiveDrivers = useMemo(
    () => (demoEnabled && (drivers?.length ?? 0) === 0 ? demoDriversFull : (drivers ?? [])),
    [demoEnabled, drivers]
  );
  const showingDemo = demoEnabled && (drivers?.length ?? 0) === 0;

  const today = getStockholmDateKey();
  const week = getStockholmWeekKeys();
  const weekHours = (driverId: string) => (assignments ?? []).filter(a => a.assigned_driver_id === driverId && a.actual_start && a.actual_stop && getStockholmDateKey(a.actual_start) >= week.start && getStockholmDateKey(a.actual_start) <= week.end).reduce((sum,a) => sum + Math.max(0,(new Date(a.actual_stop!).getTime()-new Date(a.actual_start!).getTime())/3600000),0);
  const vehicleLabel = (driverId: string) => {
    if (!assignmentsAvailable) return '–';
    const job = (assignments ?? []).find(a => a.assigned_driver_id === driverId && a.status === 'active' && a.vehicle_id);
    const vehicle = vehicles?.find(v => v.id === job?.vehicle_id);
    return vehicle ? `${vehicle.name}${vehicle.registration_number ? ' · '+vehicle.registration_number : ''}` : 'Ej tilldelat';
  };

  const driverStats = useMemo(() => {
    const map = new Map<string, { todayHours: number; activeToday: boolean; todayCount: number }>();
    (assignments ?? []).forEach(a => {
      if (getStockholmDateKey(a.scheduled_start) !== today || a.status === 'cancelled') return;
      const id = a.assigned_driver_id;
      const prev = map.get(id) || { todayHours: 0, activeToday: false, todayCount: 0 };
      prev.todayCount++;
      if (a.status === 'active') prev.activeToday = true;
      if (a.actual_start && a.actual_stop) {
        prev.todayHours += (new Date(a.actual_stop).getTime() - new Date(a.actual_start).getTime()) / 3600000;
      }
      map.set(id, prev);
    });
    return map;
  }, [assignments, today]);

  const filtered = useMemo(() => {
    let list = effectiveDrivers;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((d) => d.full_name.toLowerCase().includes(q) || d.email.toLowerCase().includes(q));
    }
    if (filter === 'available') list = list.filter((d) => d.is_available);
    else if (filter === 'active' && assignmentsAvailable) list = list.filter((d) => driverStats.get(d.id)?.activeToday);
    else if (filter === 'inactive' && assignmentsAvailable) list = list.filter((d) => !driverStats.get(d.id)?.todayCount);
    return list;
  }, [effectiveDrivers, search, filter, driverStats, assignmentsAvailable]);

  const getCompensation = (driverId: string) => (compensations ?? []).find(c => c.driver_id === driverId);

  return (
    <AdminLayout title="Förare">
      <div className="space-y-6">
        {showingDemo && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-900/40 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
            Demo-läge — visar exempelförare. Klicka <strong>Lägg till förare</strong> eller <strong>Bjud in</strong> för att lägga upp ditt riktiga team.
          </div>
        )}
        {/* Top bar */}
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">{effectiveDrivers.length} förare</p>
            <DriverViewPreview />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input aria-label="Sök förare" placeholder="Sök förare…" value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-9 sm:w-[200px]" />
            </div>
            {companyId ? (
              <>
                <InviteDriverModal companyId={companyId} onCreated={() => { setInvitationRevision(current => current + 1); setActiveTab('invitations'); }} />
                <CreateDriverModal companyId={companyId} />
              </>
            ) : (
              <Button disabled><Plus className="h-4 w-4 mr-1" /> Lägg till förare</Button>
            )}
          </div>
        </div>

        {assignmentsError && !showingDemo && <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning"><AlertTriangle className="h-4 w-4 shrink-0" /><p className="min-w-0 flex-1">Uppdragsläget och timmarna kunde inte hämtas.</p><Button variant="outline" size="sm" disabled={assignmentsFetching} onClick={() => void refetchAssignments()}>Försök igen</Button></div>}

        {/* Tabs: Drivers / Invitations */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="drivers" className="gap-1.5">
              <Users className="h-4 w-4" /> Förare
            </TabsTrigger>
            <TabsTrigger value="invitations" className="gap-1.5">
              <Mail className="h-4 w-4" /> Inbjudningar
            </TabsTrigger>
          </TabsList>

          <TabsContent value="drivers" className="mt-4">
            {/* Filter pills */}
            <div className="flex gap-2 flex-wrap mb-4">
              {filters.map(f => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  aria-pressed={filter === f.key}
                  disabled={!assignmentsAvailable && ['active', 'inactive'].includes(f.key)}
                  className={`px-3 py-1 text-sm rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    filter === f.key
                      ? 'bg-foreground text-background'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

        {/* Driver grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-48 rounded-lg" />)}
          </div>
        ) : isError && !showingDemo ? (
          <div role="alert" className="rounded-xl border border-destructive/20 bg-card p-6 text-center">
            <AlertTriangle className="mx-auto mb-3 h-6 w-6 text-destructive" />
            <p className="text-sm font-medium">Förarna kunde inte hämtas.</p>
            <Button className="mt-4" variant="outline" disabled={isFetching} onClick={() => void refetch()}>Försök igen</Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-card rounded-lg border border-dashed border-border px-6 py-12 text-center">
            <Users className="h-8 w-8 text-muted-foreground/50 mx-auto mb-3" />
            <p className="text-sm font-medium">{search || filter !== 'all' ? 'Inga förare matchar urvalet.' : 'Lägg till din första förare.'}</p>
            <div className="mt-4">{search || filter !== 'all' ? <Button variant="outline" onClick={() => { setSearch(''); setFilter('all'); }}>Rensa filter</Button> : companyId && <CreateDriverModal companyId={companyId} />}</div>
          </div>
        ) : (
          <div className="rounded-2xl border overflow-hidden"><Table><TableHeader><TableRow><TableHead>Namn</TableHead><TableHead>Telefon</TableHead><TableHead>Fordon</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Timmar denna vecka</TableHead><TableHead>Åtgärder</TableHead></TableRow></TableHeader><TableBody>{filtered.map(driver => {
            const stats = driverStats.get(driver.id);const comp = getCompensation(driver.id);const isActive = stats?.activeToday;
            return <TableRow key={driver.id}><TableCell><button className="text-left" onClick={() => !showingDemo && setSelectedDriver(driver)}><span className="block font-medium">{driver.full_name}</span><span className="block break-all text-xs text-muted-foreground">{driver.email}</span></button></TableCell>
             <TableCell className="text-muted-foreground">Ej registrerad</TableCell><TableCell>{vehicleLabel(driver.id)}</TableCell><TableCell><span className="admin-status" data-tone={assignmentsAvailable && isActive ? 'green' : 'gray'}>{!assignmentsAvailable ? 'Uppdragsläge okänt' : isActive ? 'På uppdrag' : driver.is_available ? 'Ledig' : 'Ej tillgänglig'}</span></TableCell>
             <TableCell className="text-right">{assignmentsAvailable ? `${weekHours(driver.id).toLocaleString('sv-SE',{maximumFractionDigits:1})} h` : '–'}</TableCell>
             <TableCell><div className="flex flex-wrap gap-1"><Button variant="ghost" size="sm" asChild><Link to={`/admin/assignments?driver=${driver.id}`}><Briefcase className="h-4 w-4 mr-1" />Uppdrag</Link></Button><CompensationDialog driverId={driver.id} driverName={driver.full_name} existing={comp} /></div></TableCell>
            </TableRow>;
          })}</TableBody></Table></div>
        )}
          </TabsContent>

          <TabsContent value="invitations" className="mt-4">
            {companyId ? (
              <InvitationsList key={`${companyId}:${invitationRevision}`} companyId={companyId} />
            ) : (
              <p className="text-sm text-muted-foreground">Inget företag kopplat</p>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Driver Detail Sheet */}
      {selectedDriver && (
        <DriverDetailSheet
          driver={selectedDriver}
          assignments={assignments ?? []}
          assignmentsAvailable={assignmentsAvailable}
          onClose={() => setSelectedDriver(null)}
        />
      )}
    </AdminLayout>
  );
}
