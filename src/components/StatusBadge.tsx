import { useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Check, AlertTriangle } from 'lucide-react';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const config: Record<string, { label: string; dot?: string; dotPulse?: boolean; icon?: 'check' | 'warning'; bg: string; text: string }> = {
  pending:     { label: 'Planerad',    dot: 'bg-info', bg: 'bg-info/15', text: 'text-info' },
  active:      { label: 'Pågående',    dot: 'bg-success', dotPulse: true, bg: 'bg-success/15', text: 'text-success' },
  completed:   { label: 'Slutförd',    icon: 'check', bg: 'bg-bill/15', text: 'text-bill' },
  delayed:     { label: 'Försenad',    dot: 'bg-warning', bg: 'bg-warning/15', text: 'text-warning' },
  cancelled:   { label: 'Avbokad',     bg: 'bg-muted',     text: 'text-muted-foreground' },
  unassigned:  { label: 'Ej tilldelad', bg: 'bg-warning/15', text: 'text-warning' },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const admin = useLocation().pathname.startsWith('/admin');
  const labels: Record<string, string> = {completed: 'Klar', active: 'Pågår', pending: 'Planerad', unassigned: 'Ej tilldelad', delayed: 'Problem', cancelled: 'Avbokad'};
  const tone = ({ pending: 'blue', active: 'green', completed: 'violet', unassigned: 'orange', delayed: 'red' } as Record<string, string>)[status] ?? 'gray';
  const c = config[status] ?? { label: status, bg: 'bg-muted', text: 'text-muted-foreground' };

  return (
    <span data-tone={tone} className={cn(admin && 'admin-status',
      'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold',
      c.bg, c.text,
      className
    )}>
      {c.dot && (
        <span className="relative flex h-1.5 w-1.5">
          {c.dotPulse && <span className={cn('motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full opacity-75', c.dot)} />}
          <span className={cn('relative inline-flex rounded-full h-1.5 w-1.5', c.dot)} />
        </span>
      )}
      {c.icon === 'check' && <Check className="h-3 w-3" />}
      {c.icon === 'warning' && <AlertTriangle className="h-3 w-3" />}
      {admin ? labels[status] || c.label : c.label}
    </span>
  );
}
