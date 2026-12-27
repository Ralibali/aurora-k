import { Sparkles, X } from 'lucide-react';
import { useDemoMode } from '@/hooks/useDemoMode';

export function DemoBanner() {
  const { enabled, disable } = useDemoMode();
  if (!enabled) return null;

  return (
    <div className="border-b border-warning/30 bg-warning/10 text-warning">
      <div className="flex items-center gap-3 px-4 md:px-6 py-2 text-xs">
        <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold">
          <Sparkles className="h-3.5 w-3.5" />
          Demoläge är aktivt
        </span>
        <span className="hidden sm:inline text-muted-foreground">
          Översikt och dispatch visar exempeldata. Övriga vyer kan visa dina egna uppgifter.
        </span>
        <button
          onClick={disable}
          className="ml-auto inline-flex min-h-8 shrink-0 items-center gap-1 font-medium hover:underline"
        >
          <X className="h-3.5 w-3.5" />
          Ta bort exempeldata
        </button>
      </div>
    </div>
  );
}
