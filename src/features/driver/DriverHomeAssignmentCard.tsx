import { ArrowRight, ChevronRight, MapPin, Route } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import { formatStockholmTime, getStockholmDateKey } from '@/features/dispatch/dispatch-utils';
import { driverAssignmentPath } from './assignment-flow';
import { ShipmentInline } from '@/features/shipment/ShipmentSummary';
import { shipmentFromRow } from '@/features/shipment/shipment';

type Assignment = {
  id: string;
  title: string;
  status: string;
  actual_start?: string | null;
  scheduled_start: string;
  pickup_address?: string | null;
  delivery_address?: string | null;
  address?: string | null;
  service_type?: string | null;
  customer?: { name?: string | null } | null;
};

export function DriverHomeAssignmentCard({ assignment, primary = false, sequence }: {
  assignment: Assignment;
  primary?: boolean;
  sequence?: number;
}) {
  const pickup = assignment.pickup_address || assignment.address || 'Adress saknas';
  const route = assignment.delivery_address ? `${pickup} → ${assignment.delivery_address}` : pickup;

  if (!primary) return (
    <Link to={driverAssignmentPath(assignment.id)} className="driver-assignment-row">
      {sequence && <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">{sequence}</span>}
      <div className="driver-row-time">{formatStockholmTime(assignment.scheduled_start)}<span>{getStockholmDateKey(assignment.scheduled_start)}</span></div>
      <div className="driver-row-copy"><h3>{assignment.title}</h3><p>{route}</p><ShipmentInline details={shipmentFromRow(assignment)} className="mt-1" /><div className="mt-2"><StatusBadge status={assignment.status} /></div></div>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );

  return (
    <Link to={driverAssignmentPath(assignment.id)} className="driver-next-card">
      <div className="driver-next-inner">
        <div className="driver-next-meta"><span className="driver-next-id">UPPDRAG {assignment.id.slice(0, 8).toUpperCase()}</span><StatusBadge status={assignment.status} /></div>
        <h3>{assignment.title}</h3>
        <div className="driver-next-timing"><span className="driver-next-time">{formatStockholmTime(assignment.scheduled_start)}</span><span className="driver-next-date">{getStockholmDateKey(assignment.scheduled_start)}</span></div>
        <div className="driver-route">
          <div className="driver-stop"><MapPin aria-hidden="true" /><span><strong>Hämta</strong>{pickup}</span></div>
          {assignment.delivery_address && <div className="driver-stop"><Route aria-hidden="true" /><span><strong>Lämna</strong>{assignment.delivery_address}</span></div>}
        </div>
        <ShipmentInline details={shipmentFromRow(assignment)} className="mt-3 text-muted-foreground" />
        {assignment.customer?.name && <p className="driver-next-customer">{assignment.customer.name}</p>}
        {assignment.service_type && <p className="mt-2 text-xs text-muted-foreground">{assignment.service_type}</p>}
      </div>
      <div className="driver-next-action"><span>{assignment.actual_start ? 'Fortsätt körning' : 'Öppna och starta körning'}</span><ArrowRight aria-hidden="true" /></div>
    </Link>
  );
}
