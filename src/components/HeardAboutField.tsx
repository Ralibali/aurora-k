import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { HEARD_ABOUT_OPTIONS, isHeardAbout, type HeardAbout } from '@/lib/lead-heard-about';

interface HeardAboutFieldProps {
  id: string;
  value: HeardAbout | null;
  onChange: (value: HeardAbout | null) => void;
  lang?: 'sv' | 'en';
  className?: string;
  labelClassName?: string;
}

const copy = {
  sv: { label: 'Hur hittade du oss?', optional: '(valfritt)', placeholder: 'Välj ett alternativ' },
  en: { label: 'How did you find us?', optional: '(optional)', placeholder: 'Choose an option' },
} as const;

/** Valfri fråga i lead-formulären. Native select ger telefonens egen väljare. */
export function HeardAboutField({ id, value, onChange, lang = 'sv', className, labelClassName }: HeardAboutFieldProps) {
  const text = copy[lang];
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={id} className={cn('text-sm', labelClassName)}>
        {text.label} <span className="font-normal text-muted-foreground">{text.optional}</span>
      </Label>
      <select
        id={id}
        value={value ?? ''}
        onChange={(event) => onChange(isHeardAbout(event.target.value) ? event.target.value : null)}
        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
      >
        <option value="">{text.placeholder}</option>
        {HEARD_ABOUT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>{option[lang]}</option>
        ))}
      </select>
    </div>
  );
}
