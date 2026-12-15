import { lazy, Suspense, useId, useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { CalendarDays } from 'lucide-react';
import { Input } from './input';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { cn } from '@/lib/utils';
import { isSwedishDate, isSwedishDateTime, isSwedishTime } from '@/lib/swedish-date';

const SwedishCalendar = lazy(() => import('./swedish-calendar'));
const formats = {
  date: { hint: 'ÅÅÅÅ-MM-DD', valid: isSwedishDate, example: '2026-12-03' },
  time: { hint: 'TT:MM', valid: isSwedishTime, example: '09:30' },
  'datetime-local': { hint: 'ÅÅÅÅ-MM-DD TT:MM', valid: isSwedishDateTime, example: '2026-12-03 09:30' },
};

type Props = Omit<ComponentProps<'input'>, 'type' | 'value' | 'defaultValue' | 'onChange' | 'ref'> & {
  type: keyof typeof formats;
  value: string;
  onValueChange: (value: string) => void;
};

// Mobile numeric keyboards often have no colon or dash. Add separators only
// when typing at the end, never reinterpret a pasted date with an invalid year.
function formatEntry(text: string, previous: string, hint: string) {
  if (text.startsWith(previous) && text.length === previous.length + 1 && /\d$/.test(text)) {
    const separator = hint[previous.length];
    if (separator && '- :'.includes(separator)) return previous + separator + text.slice(-1);
  }
  return text.replace('T', ' ');
}

/** Native date inputs follow the device locale even with lang="sv". Keep a
 * local draft while typing and expose only a complete ISO value or an empty field. */
export function SwedishDateInput({ type, value, onValueChange, className, required, disabled, ...props }: Props) {
  const format = formats[type];
  const field = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const text = value ? value.replace('T', ' ') : draft ?? '';
  const invalid = text ? !format.valid(text.replace(' ', 'T')) : required;
  const error = invalid ? 'Ange ' + format.hint + ', exempelvis ' + format.example + '.' : '';
  const showError = !!error && (touched || text.length >= format.hint.length);

  useLayoutEffect(() => {
    if (value) setDraft(null);
    field.current?.setCustomValidity(error);
  }, [value, error]);

  function update(next: string) {
    const iso = next.replace(' ', 'T');
    const valid = format.valid(iso);
    setDraft(valid ? null : next);
    if (valid || value) onValueChange(valid ? iso : '');
  }

  return (
    <span className="block min-w-0" lang="sv">
      <span className="relative block">
        <Input {...props} type="text" lang="sv" inputMode="numeric" autoComplete="off" disabled={disabled}
          ref={field} required={required} value={text} placeholder={props.placeholder || format.hint}
          className={cn('tabular-nums', className, type !== 'time' && 'pr-10')}
          aria-invalid={showError || props['aria-invalid']}
          aria-describedby={[props['aria-describedby'], showError && errorId].filter(Boolean).join(' ') || undefined}
          onChange={event => update(formatEntry(event.target.value, text, format.hint))}
          onBlur={event => { setTouched(true); props.onBlur?.(event); }}
          onInvalid={event => { setTouched(true); props.onInvalid?.(event); }}
        />
        {type !== 'time' && (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <button type="button" disabled={disabled || props.readOnly} aria-label="Öppna kalender"
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary">
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" collisionPadding={4} className="max-h-[var(--radix-popover-content-available-height)] w-auto overflow-y-auto p-0" aria-label="Välj dag"
              onCloseAutoFocus={event => { event.preventDefault(); field.current?.focus(); }}>
              <Suspense fallback={<span className="block p-3">Laddar kalender…</span>}>
                <SwedishCalendar date={text.slice(0, 10)} onSelect={date => {
                  update(type === 'date' ? date : date + ' ' + text.slice(11));
                  setOpen(false);
                }} />
              </Suspense>
            </PopoverContent>
          </Popover>
        )}
      </span>
      {showError && <span id={errorId} className="mt-1 block text-xs text-destructive">{error}</span>}
    </span>
  );
}
