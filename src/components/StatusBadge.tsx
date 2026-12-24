import { useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Check, AlertTriangle } from 'lucide-react';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const config: Record<string, { label: string; dot?: string; dotPulse?: boolean; icon?: 'check' | 'warning'; border?: boolean; bg: string; text: string }> = {
  pending:     { label: 'Planerad',    dot: 'bg-sky-500',  bg: 'bg-sky-100 dark:bg-sky-400/20',  text: 'text-sky-800 dark:text-sky-200' },
  active:      { label: 'Pågående',    dot: 'bg-emerald-500', dotPulse: true, bg: 'bg-emerald-100 dark:bg-emerald-400/20', text: 'text-emerald-800 dark:text-emerald-200' },
  completed:   { label: 'Slutförd',    icon: 'check',       bg: 'bg-violet-100 dark:bg-violet-400/20', text: 'text-violet-800 dark:text-violet-200' },
  delayed:     { label: 'Försenad',    dot: 'bg-amber-500', bg: 'bg-amber-100 dark:bg-amber-500/15', text: 'text-amber-700 dark:text-amber-300' },
  cancelled:   { label: 'Avbokad',     bg: 'bg-muted',     text: 'text-muted-foreground' },
  unassigned:  { label: 'Ej tilldelad', border: true,       bg: 'bg-red-50 dark:bg-red-500/10',    text: 'text-red-600 dark:text-red-300' },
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
      c.border && 'border border-red-300 dark:border-red-500/30',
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
