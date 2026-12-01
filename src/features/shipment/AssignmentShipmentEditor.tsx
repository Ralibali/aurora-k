import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useCreateAssignmentLog, useUpdateAssignment } from '@/hooks/useData';
import type { TablesUpdate } from '@/integrations/supabase/types';
import { ShipmentFields } from './ShipmentFields';
import { parseRouteDemand, parseShipmentForm, shipmentFormFromRow, shipmentSummary, suggestedRouteDemand } from './shipment';

type EditableAssignment = { id: string; route_demand?: number | null };

/** Admin editor for shipment details on an existing assignment. */
export function AssignmentShipmentEditor({ assignment }: { assignment: EditableAssignment }) {
  const { user } = useAuth();
  const update = useUpdateAssignment();
  const createLog = useCreateAssignmentLog();
  const [form, setForm] = useState(() => shipmentFormFromRow(assignment));
  const [demand, setDemand] = useState(assignment.route_demand && assignment.route_demand > 1 ? String(assignment.route_demand) : '');
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    setError(null);
    const parsed = parseShipmentForm(form);
    if (parsed.error !== null) return setError(parsed.error);
    const routeDemand = parseRouteDemand(demand);
    if (routeDemand.error) return setError(routeDemand.error);
    const updates = {
      ...parsed.value,
      route_demand: routeDemand.value ?? suggestedRouteDemand(parsed.value) ?? 1,
    } as TablesUpdate<'assignments'>;
    update.mutate({ id: assignment.id, ...updates }, {
      onSuccess: () => {
        if (user) createLog.mutate({ assignment_id: assignment.id, user_id: user.id, action: 'shipment_updated', new_value: shipmentSummary(parsed.value) || parsed.value.customer_reference || 'Uppgifter rensade' });
      },
      onError: saveError => setError(saveError instanceof Error ? saveError.message : 'Godsuppgifterna kunde inte sparas.'),
    });
  };

  return (
    <div className="space-y-3">
      <ShipmentFields value={form} onChange={next => { setForm(next); setError(null); }} routeDemand={demand} onRouteDemandChange={setDemand} collapsible={false} />
      {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
      <Button type="button" size="sm" onClick={save} disabled={update.isPending}>{update.isPending ? 'Sparar…' : 'Spara godsuppgifter'}</Button>
    </div>
  );
}
