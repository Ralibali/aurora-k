import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { MONTHLY_FEE_SEK } from '@/lib/transport-pricing';
import type { LandingCopy, Lang } from '@/i18n/landing';

type RoiCopy = LandingCopy['roi'];

type RoiCalculatorProps = {
  t: RoiCopy;
  lang: Lang;
  monthlyPrice?: number;
  onCta: () => void;
};

// Antagandet som hela räkneexemplet vilar på – kommuniceras även i texten
// (t.roi.assumption) så att besökaren själv kan bedöma rimligheten.
const MINUTES_SAVED_PER_ASSIGNMENT = 15;
const WEEKS_PER_MONTH = 4.33;

function formatNumber(value: number, lang: Lang) {
  return new Intl.NumberFormat(lang === 'sv' ? 'sv-SE' : 'en-GB', {
    maximumFractionDigits: 0,
  }).format(value);
}

export function RoiCalculator({ t, lang, monthlyPrice = MONTHLY_FEE_SEK, onCta }: RoiCalculatorProps) {
  const [drivers, setDrivers] = useState(5);
  const [jobsPerDriver, setJobsPerDriver] = useState(12);
  const [hourlyCost, setHourlyCost] = useState(350);

  const result = useMemo(() => {
    const monthlyAssignments = drivers * jobsPerDriver * WEEKS_PER_MONTH;
    const hoursSaved = (monthlyAssignments * MINUTES_SAVED_PER_ASSIGNMENT) / 60;
    const moneySaved = hoursSaved * hourlyCost;
    const paybackMultiple = moneySaved / monthlyPrice;
    return { hoursSaved, moneySaved, paybackMultiple };
  }, [drivers, jobsPerDriver, hourlyCost, monthlyPrice]);

  const controls: {
    label: string;
    unit: string;
    value: number;
    min: number;
    max: number;
    step: number;
    set: (value: number) => void;
  }[] = [
    { label: t.driversLabel, unit: t.driversUnit, value: drivers, min: 1, max: 50, step: 1, set: setDrivers },
    { label: t.assignmentsLabel, unit: t.assignmentsUnit, value: jobsPerDriver, min: 1, max: 30, step: 1, set: setJobsPerDriver },
    { label: t.rateLabel, unit: t.rateUnit, value: hourlyCost, min: 200, max: 800, step: 25, set: setHourlyCost },
  ];

  return (
    <div className="home-roi">
      <p className="home-roi-assumption">{t.assumption}</p>
      <div className="home-roi-controls">
        {controls.map((control, index) => (
          <div className="home-roi-control" key={control.label}>
            <div className="home-roi-control-heading">
              <span id={`roi-label-${index}`}>{control.label}</span>
              <output>{formatNumber(control.value, lang)}{control.unit ? ` ${control.unit}` : ''}</output>
            </div>
            <Slider
              className="home-roi-slider"
              value={[control.value]}
              min={control.min}
              max={control.max}
              step={control.step}
              onValueChange={(values) => control.set(values[0] ?? control.value)}
              aria-label={control.label}
              aria-labelledby={`roi-label-${index}`}
            />
            <div className="home-roi-range" aria-hidden="true"><span>{formatNumber(control.min, lang)}</span><span>{formatNumber(control.max, lang)}</span></div>
          </div>
        ))}
      </div>
      <div className="home-roi-results" aria-live="polite" aria-atomic="true">
        <div><p>{t.hoursSavedLabel}</p><strong>{formatNumber(result.hoursSaved, lang)} <span>h</span></strong><p>{t.perMonth}</p></div>
        <div><p>{t.moneySavedLabel}</p><strong>{formatNumber(result.moneySaved, lang)} <span>{lang === 'sv' ? 'kr' : 'SEK'}</span></strong><p>{t.perMonth}</p></div>
      </div>
      <p className="home-roi-explanation">{lang === 'sv'
        ? `Räkneexemplet motsvarar ${formatNumber(result.paybackMultiple, lang)} gånger månadsavgiften. Det är ett antagande, ingen garanterad besparing. Setupavgiften och moms ingår inte i jämförelsen.`
        : `This example equals ${formatNumber(result.paybackMultiple, lang)} times the monthly fee. It is an assumption, not a guaranteed saving. The setup fee and VAT are not included in the comparison.`}</p>
      <button type="button" className="marketing-button" onClick={onCta}>{t.cta}<ArrowRight size={16} aria-hidden="true" /></button>
    </div>
  );
}
