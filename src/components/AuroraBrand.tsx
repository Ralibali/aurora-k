import { cn } from '@/lib/utils';

type AuroraBrandProps = { className?: string; compact?: boolean; tone?: 'default' | 'inverse' };

/** The Juice wordmark. Navigation is supplied by its surrounding link. */
export function AuroraBrand({ className, compact = false, tone = 'default' }: AuroraBrandProps) {
  return <span className={cn('aurora-brand', tone === 'inverse' && 'aurora-brand-inverse', compact && 'aurora-brand-compact', className)} aria-label="Aurora Transport"><svg width="25" height="25" viewBox="0 0 24 24" fill="none" aria-hidden="true"><ellipse cx="12" cy="9.5" rx="8.5" ry="4.5" transform="rotate(-18 12 9.5)" stroke="currentColor" strokeWidth="2.2" /><ellipse cx="12.5" cy="18" rx="3.2" ry="2" fill="currentColor" /></svg><span className="aurora-brand-name">au<span className="aurora-brand-accent">r</span>ora{!compact && <span className="aurora-brand-descriptor"> Transport</span>}</span></span>;
}
