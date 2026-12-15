import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { TablesInsert, TablesUpdate } from '@/integrations/supabase/types';
import { toast } from 'sonner';
import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';

// ─── CUSTOMERS ───────────────────────────────────────────
export function useCustomers() {
  const { companyId } = useAuth();
  return useQuery({
    queryKey: ['customers', companyId],
    queryFn: async () => {
      const q = supabase.from('customers').select('*').order('name');
      if (companyId) q.eq('company_id', companyId);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
    enabled: !!companyId,
  });
}

export function useCustomer(id: string | undefined) {
  return useQuery({
    queryKey: ['customers', id],
    queryFn: async () => {
      if (!id) throw new Error('No ID');
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });
}

export function useCreateCustomer() {
  const qc = useQueryClient();
  const { companyId } = useAuth();
  return useMutation({
    mutationFn: async (customer: {
      name: string;
      org_number?: string | null;
      invoice_address?: string | null;
      visit_address?: string | null;
      contact_person?: string | null;
      email?: string | null;
      phone?: string | null;
      price_per_delivery?: number | null;
      price_per_hour?: number | null;
      pricing_type?: string;
      payment_terms_days?: number;
      notes?: string | null;
    }) => {
      const { data, error } = await supabase.from('customers').insert({ ...customer, company_id: companyId }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customers'] });
      toast.success('Kund skapad!');
    },
    onError: (e: Error) => toast.error('Kunde inte skapa kund: ' + e.message),
  });
}

export function useUpdateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & TablesUpdate<'customers'>) => {
      const { data, error } = await supabase.from('customers').update(updates).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['customers'] });
      qc.invalidateQueries({ queryKey: ['customers', data.id] });
      toast.success('Kund sparad!');
    },
    onError: (e: Error) => toast.error('Kunde inte spara: ' + e.message),
  });
}

// ─── PROFILES (drivers) ─────────────────────────────────
export function useDrivers() {
  const { companyId } = useAuth();
  return useQuery({
    queryKey: ['drivers', companyId],
    queryFn: async () => {
      const q = supabase.from('profiles').select('*').eq('role', 'driver').order('full_name');
      if (companyId) q.eq('company_id', companyId);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
    enabled: !!companyId,
  });
}

export function useProfile(id: string | undefined) {
  return useQuery({
    queryKey: ['profiles', id],
    queryFn: async () => {
      if (!id) throw new Error('No ID');
      const { data, error } = await supabase.from('profiles').select('*').eq('id', id).single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });
}

// ─── ASSIGNMENTS (with realtime) ────────────────────────
export function useAssignments() {
  const qc = useQueryClient();
  const { companyId } = useAuth();

  useEffect(() => {
    const channelName = `assignments-realtime-${Math.random().toString(36).slice(2)}`;
    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'assignments' }, () => {
        qc.invalidateQueries({ queryKey: ['assignments'] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [qc]);

  return useQuery({
    queryKey: ['assignments', companyId],
    queryFn: async () => {
      const q = supabase
        .from('assignments')
        .select('*, customer:customers(*), driver:profiles!assignments_assigned_driver_id_fkey(*)')
        .order('scheduled_start', { ascending: false });
      if (companyId) q.eq('company_id', companyId);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
    staleTime: 30 * 1000,
    enabled: !!companyId,
  });
}

export function useAssignment(id: string | undefined) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!id) return;
    const channel = supabase
      .channel(`assignment-${id}-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'assignments', filter: `id=eq.${id}` }, () => {
        qc.invalidateQueries({ queryKey: ['assignments', id] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [id, qc]);

  return useQuery({
    queryKey: ['assignments', id],
    queryFn: async () => {
      if (!id) throw new Error('No ID');
      const { data, error } = await supabase
        .from('assignments')
        .select('*, customer:customers(*), driver:profiles!assignments_assigned_driver_id_fkey(*), vehicle:vehicles(name, registration_number)')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });
}

export function useDriverAssignments(driverId: string | undefined) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!driverId) return;
    const channel = supabase
      .channel(`driver-assignments-${driverId}-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'assignments', filter: `assigned_driver_id=eq.${driverId}` }, () => {
        qc.invalidateQueries({ queryKey: ['assignments', 'driver', driverId] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [driverId, qc]);

  return useQuery({
    queryKey: ['assignments', 'driver', driverId],
    queryFn: async () => {
      if (!driverId) throw new Error('No driver ID');
      const { data, error } = await supabase
        .from('assignments')
        .select('*, customer:customers(*), driver:profiles!assignments_assigned_driver_id_fkey(*)')
        .eq('assigned_driver_id', driverId)
        .order('scheduled_start', { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!driverId,
  });
}

export function deliverAssignmentNotifications() {
  void supabase.functions.invoke('dispatch-notifications').then(({ data, error }) => {
    if (error || data?.failed) toast.warning('Uppdraget är sparat. Mejlaviseringen väntar på ett nytt försök.');
  }).catch(() => toast.warning('Uppdraget är sparat. Mejlaviseringen väntar på ett nytt försök.'));
}

export function useCreateAssignment() {
  const qc = useQueryClient();
  const { companyId } = useAuth();
  return useMutation({
    mutationFn: async (assignment: {
      title: string;
      customer_id: string;
      address: string;
      instructions?: string | null;
      scheduled_start: string;
      scheduled_end?: string | null;
      assigned_driver_id: string;
      priority?: string;
      admin_comment?: string | null;
      require_signature?: boolean;
      require_photo?: boolean;
      cost?: number | null;
      vehicle_id?: string | null;
      order_id?: string | null;
      geofence_radius?: number | null;
      geofence_lat?: number | null;
      geofence_lng?: number | null;
    }) => {
      if (!companyId) throw new Error('Företaget kunde inte läsas. Logga in igen och försök på nytt.');
      const { data, error } = await supabase.from('assignments').insert({ ...assignment, company_id: companyId }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['assignments'] });
      toast.success('Uppdrag skapat!');
      deliverAssignmentNotifications();
    },
    onError: (e: Error) => toast.error('Kunde inte skapa uppdrag: ' + e.message),
  });
}

// One INSERT makes a recurring series atomic: a failed row rolls back the series.
// The form owns feedback so a retry never displays both success and failure.
export function useCreateAssignments() {
  const qc = useQueryClient();
  const { companyId } = useAuth();
  return useMutation({
    mutationFn: async (assignments: TablesInsert<'assignments'>[]) => {
      if (!companyId) throw new Error('Företaget kunde inte läsas. Logga in igen och försök på nytt.');
      if (!assignments.length || assignments.length > 200) throw new Error('Välj mellan 1 och 200 uppdrag.');
      const { data, error } = await supabase.from('assignments')
        .insert(assignments.map(assignment => ({ ...assignment, company_id: companyId }))).select();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['assignments'] });
      deliverAssignmentNotifications();
    },
  });
}

export function useUpdateAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & TablesUpdate<'assignments'>) => {
      const { data, error } = await supabase.from('assignments').update(updates).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['assignments'] });
      qc.invalidateQueries({ queryKey: ['assignments', data.id] });
      toast.success('Uppdrag uppdaterat');
      deliverAssignmentNotifications();
    },
    onError: (e: Error) => toast.error('Kunde inte uppdatera: ' + e.message),
  });
}

export function useDriverUpdateAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: { id: string; driver_comment?: string | null }) => {
      const { error } = await supabase.rpc('driver_update_assignment', {
        _id: params.id, _driver_comment: params.driver_comment ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['assignments'] });
      toast.success('Uppdrag uppdaterat');
    },
    onError: (e: Error) => toast.error('Kunde inte uppdatera: ' + e.message),
  });
}

export function useDeleteAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('assignments').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['assignments'] });
      toast.success('Uppdraget borttaget');
    },
    onError: (e: Error) => toast.error('Kunde inte ta bort: ' + e.message),
  });
}

export function useCancelAssignment() {
  const qc = useQueryClient();
  const { companyId } = useAuth();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!companyId) throw new Error('Företag saknas.');
      const { data, error } = await supabase.from('assignments')
        .update({ status: 'cancelled' })
        .eq('company_id', companyId)
        .eq('id', id)
        .in('status', ['pending', 'unassigned', 'active', 'delayed'])
        .select('id')
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => toast.success('Uppdraget avbokat'),
    onSettled: async () => { await qc.invalidateQueries({ queryKey: ['assignments'] }); },
  });
}

export function useBulkAssignDriver() {
  const qc = useQueryClient();
  const { companyId } = useAuth();
  return useMutation({
    mutationFn: async ({ assignmentIds, driverId }: { assignmentIds: string[]; driverId: string }) => {
      const ids = [...new Set(assignmentIds)];
      if (!companyId || !driverId || ids.length === 0) throw new Error('Välj uppdrag och chaufför först.');
      const { data, error } = await supabase
        .from('assignments')
        .update({ assigned_driver_id: driverId })
        .eq('company_id', companyId)
        .in('id', ids)
        .in('status', ['pending', 'unassigned'])
        .is('actual_start', null)
        .select('id');
      if (error) throw error;
      if (data.length) deliverAssignmentNotifications();
      if (data.length !== ids.length) throw new Error('Några uppdrag har ändrats. Kontrollera tilldelningen innan du försöker igen.');
      return data;
    },
    onSettled: async () => {
      // A concurrent status change can leave only part of the selection eligible.
      // Refresh even on failure so the dispatcher sees what actually changed.
      await qc.invalidateQueries({ queryKey: ['assignments'] });
    },
  });
}

// ─── ASSIGNMENT LOGS ────────────────────────────────────
export function useAssignmentLogs(assignmentId: string | undefined) {
  return useQuery({
    queryKey: ['assignment_logs', assignmentId],
    queryFn: async () => {
      if (!assignmentId) throw new Error('No ID');
      const { data, error } = await supabase
        .from('assignment_logs')
        .select('*')
        .eq('assignment_id', assignmentId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!assignmentId,
  });
}

export function useCreateAssignmentLog() {
  const qc = useQueryClient();
  const { companyId } = useAuth();
  return useMutation({
    mutationFn: async (log: {
      assignment_id: string;
      user_id: string;
      action: string;
      old_value?: string | null;
      new_value?: string | null;
    }) => {
      const { error } = await supabase.from('assignment_logs').insert({ ...log, company_id: companyId });
      if (error) throw error;
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['assignment_logs', variables.assignment_id] });
    },
  });
}

// ─── INVOICES ────────────────────────────────────────────
export function useInvoices() {
  const { companyId } = useAuth();
  return useQuery({
    queryKey: ['invoices', companyId],
    queryFn: async () => {
      const q = supabase
        .from('invoices')
        .select('*, customer:customers(*)')
        .order('invoice_number', { ascending: false });
      if (companyId) q.eq('company_id', companyId);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
    staleTime: 60 * 1000,
    enabled: !!companyId,
  });
}

export function useNextInvoiceNumber() {
  return useQuery({
    queryKey: ['next_invoice_number'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('next_invoice_number');
      if (error) throw error;
      return data as number;
    },
  });
}

export function useCreateInvoice() {
  const qc = useQueryClient();
  const { companyId } = useAuth();
  return useMutation({
    mutationFn: async (invoice: {
      invoice_number: number;
      customer_id: string;
      assignment_ids: string[];
      status?: string;
      invoice_date?: string;
      due_date: string;
      total_ex_vat: number;
      vat_amount: number;
      total_inc_vat: number;
      reference?: string | null;
      message?: string | null;
    }) => {
      const { data, error } = await supabase.from('invoices').insert({ ...invoice, company_id: companyId }).select().single();
      if (error) throw error;
      await supabase.from('assignments').update({ invoiced: true }).in('id', invoice.assignment_ids);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: ['assignments'] });
      qc.invalidateQueries({ queryKey: ['next_invoice_number'] });
      toast.success('Faktura skapad!');
    },
    onError: (e: Error) => toast.error('Kunde inte skapa faktura: ' + e.message),
  });
}

export function useUpdateInvoiceStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from('invoices').update({ status }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invoices'] });
      toast.success('Fakturastatus uppdaterad');
    },
    onError: (e: Error) => toast.error('Kunde inte uppdatera: ' + e.message),
  });
}

// ─── SETTINGS ────────────────────────────────────────────
export function useSettings() {
  const { companyId } = useAuth();
  return useQuery({
    queryKey: ['settings', companyId],
    queryFn: async () => {
      const q = supabase.from('settings').select('*').limit(1);
      if (companyId) q.eq('company_id', companyId);
      const { data, error } = await q.maybeSingle();
      if (error) throw error;
      return data;
    },
    staleTime: 10 * 60 * 1000,
    enabled: !!companyId,
  });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (updates: { id: string } & TablesUpdate<'settings'>) => {
      const { id, ...rest } = updates;
      const payload = Object.fromEntries(
        Object.entries(rest).filter(([, value]) => value !== undefined)
      ) as TablesUpdate<'settings'>;

      if (Object.keys(payload).length === 0) {
        const { data, error } = await supabase.from('settings').select('*').eq('id', id).maybeSingle();
        if (error) throw error;
        if (!data) throw new Error('Inställningarna kunde inte hittas');
        return data;
      }

      const { data, error } = await supabase
        .from('settings')
        .update(payload)
        .eq('id', id)
        .select()
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error('Inställningarna kunde inte sparas');
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settings'] });
      toast.success('Inställningar sparade!');
    },
    onError: (e: Error) => toast.error('Kunde inte spara: ' + e.message),
  });
}

export function useCreateSettings() {
  const qc = useQueryClient();
  const { companyId } = useAuth();
  return useMutation({
    mutationFn: async (settings: { company_name: string } & Omit<TablesInsert<'settings'>, 'company_id'>) => {
      const payload = Object.fromEntries(
        Object.entries({ ...settings, company_id: companyId }).filter(([, value]) => value !== undefined)
      ) as TablesInsert<'settings'>;
      const { data, error } = await supabase.from('settings').insert(payload).select().maybeSingle();
      if (error) throw error;
      if (!data) throw new Error('Inställningarna kunde inte skapas');
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settings'] });
      toast.success('Inställningar sparade!');
    },
    onError: (e: Error) => toast.error('Kunde inte spara: ' + e.message),
  });
}

// ─── DRIVER COMPENSATION ────────────────────────────────
export function useDriverCompensations() {
  const { companyId } = useAuth();
  return useQuery({
    queryKey: ['driver_compensations', companyId],
    queryFn: async () => {
      const q = supabase.from('driver_compensation').select('*');
      if (companyId) q.eq('company_id', companyId);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
    enabled: !!companyId,
  });
}

export function useDriverCompensation(driverId: string | undefined) {
  return useQuery({
    queryKey: ['driver_compensation', driverId],
    queryFn: async () => {
      if (!driverId) throw new Error('No ID');
      const { data, error } = await supabase
        .from('driver_compensation')
        .select('*')
        .eq('driver_id', driverId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!driverId,
  });
}

export function useUpsertDriverCompensation() {
  const qc = useQueryClient();
  const { companyId } = useAuth();
  return useMutation({
    mutationFn: async (comp: {
      driver_id: string;
      compensation_type: 'hourly' | 'per_assignment' | 'monthly';
      hourly_rate?: number;
      per_assignment_rate?: number;
      monthly_salary?: number;
      tax_table?: string | null;
      notes?: string | null;
    }) => {
      const { data, error } = await supabase
        .from('driver_compensation')
        .upsert([{ ...comp, company_id: companyId }], { onConflict: 'driver_id' })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['driver_compensations'] });
      qc.invalidateQueries({ queryKey: ['driver_compensation'] });
    },
  });
}
